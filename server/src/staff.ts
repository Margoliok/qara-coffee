import type pg from 'pg';
import { checkPin, type Device, newCode, newToken, openSession, sha } from './auth.ts';
import { type Db, one, rows, tx } from './db.ts';
import { AppError } from './errors.ts';

export const STAFF_HOURS = 14;
const MAX_FAILS = 5, LOCK_MIN = 5;

export const logAction = (db: Db, staffId: number | null, deviceId: number | null, action: string, detail: object = {}) =>
  db.query('insert into staff_log (staff_id, device_id, action, detail) values ($1,$2,$3,$4)', [staffId, deviceId, action, JSON.stringify(detail)]);

/** Одноразовый код, которым планшет привязывается к кофейне. Действует 30 минут. */
export async function createDeviceCode(db: Db, locationId: string) {
  const code = newCode();
  await db.query(`insert into devices (location_id, code_hash, code_expires_at) values ($1, $2, now() + interval '30 minutes')`, [locationId, sha(code)]);
  return code;
}

export async function claimDevice(db: Db, code: string) {
  const token = newToken();
  const d = await one(db, `update devices set token_hash = $2, code_hash = null, code_expires_at = null
    where code_hash = $1 and code_expires_at > now() and not revoked returning id`, [sha(code.trim().toUpperCase()), sha(token)]);
  if (!d) throw new AppError('bad_code', 401);
  return token;
}

export const staffNames = (db: Db) => rows(db, 'select id, name from staff where active order by name');

/** Вход по PIN. После пяти ошибок планшет блокируется на пять минут. */
export async function loginStaff(pool: pg.Pool, device: Device, staffId: number, pin: string) {
  // Ошибку возвращаем из транзакции, а не бросаем: счётчик попыток должен сохраниться
  const out = await tx(pool, async (c): Promise<{ token: string } | AppError> => {
    const d = (await one<Device>(c, 'select * from devices where id = $1 for update', [device.id]))!;
    if (d.pin_locked_until && d.pin_locked_until > new Date()) return new AppError('pin_locked', 429, { until: d.pin_locked_until });
    const s = await one(c, 'select id, pin_hash from staff where id = $1 and active', [staffId]);
    if (s && await checkPin(pin, s.pin_hash)) {
      await c.query('update devices set pin_fails = 0, pin_locked_until = null where id = $1', [d.id]);
      await logAction(c, s.id, d.id, 'login');
      return { token: await openSession(c, { staff: s.id, device: d.id }, STAFF_HOURS) };
    }
    const fails = d.pin_fails + 1, lock = fails >= MAX_FAILS;
    await c.query('update devices set pin_fails = $2, pin_locked_until = case when $3 then now() + make_interval(mins => $4) end where id = $1', [d.id, lock ? 0 : fails, lock, LOCK_MIN]);
    await logAction(c, s?.id ?? null, d.id, 'login_failed');
    return new AppError('bad_pin', 401, { left: lock ? 0 : MAX_FAILS - fails });
  });
  if (out instanceof AppError) throw out;
  return out.token;
}
