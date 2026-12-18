import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { type Db, one } from './db.ts';

const kdf = promisify(scrypt) as (p: string, s: Buffer, n: number) => Promise<Buffer>;

export const sha = (s: string) => createHash('sha256').update(s).digest('hex');
export const newToken = () => randomBytes(32).toString('base64url');
/** Код привязки планшета: 8 знаков без похожих букв и цифр */
export const newCode = () => Array.from({ length: 8 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[randomInt(31)]).join('');

export async function hashPin(pin: string) {
  const salt = randomBytes(16);
  return salt.toString('hex') + ':' + (await kdf(pin, salt, 32)).toString('hex');
}
export async function checkPin(pin: string, stored: string) {
  const [salt, hash] = stored.split(':');
  return timingSafeEqual(await kdf(pin, Buffer.from(salt!, 'hex'), 32), Buffer.from(hash!, 'hex'));
}

export async function openSession(db: Db, who: { customer?: number; staff?: number; device?: number }, hours: number) {
  const token = newToken();
  await db.query(`insert into sessions (token_hash, customer_id, staff_id, device_id, expires_at)
    values ($1, $2, $3, $4, now() + make_interval(hours => $5))`, [sha(token), who.customer ?? null, who.staff ?? null, who.device ?? null, hours]);
  return token;
}

export interface Customer {
  id: number; telegram_id: number | null; first_name: string; phone: string | null; lang: 'kk' | 'ru';
  location_id: string | null; consent_at: Date | null; bot_blocked: boolean;
}
export const customerByToken = (db: Db, token: string) => one<Customer>(db,
  'select c.* from sessions s join customers c on c.id = s.customer_id where s.token_hash = $1 and s.expires_at > now() and c.deleted_at is null', [sha(token)]);

export interface Device { id: number; location_id: string; pin_fails: number; pin_locked_until: Date | null }
export const deviceByToken = (db: Db, token: string) => one<Device>(db, 'select * from devices where token_hash = $1 and not revoked', [sha(token)]);

export interface Staff { id: number; name: string; role: 'barista' | 'manager' }
export const staffByToken = (db: Db, token: string, deviceId: number) => one<Staff>(db,
  `select f.id, f.name, f.role from sessions s join staff f on f.id = s.staff_id
   where s.token_hash = $1 and s.device_id = $2 and s.expires_at > now() and f.active`, [sha(token), deviceId]);

/** Вход гостя по Telegram: находит или создаёт аккаунт */
export async function upsertTelegramCustomer(db: Db, user: { id: number; first_name?: string; language_code?: string }) {
  return (await one<Customer>(db, `insert into customers (telegram_id, first_name, lang) values ($1, $2, $3)
    on conflict (telegram_id) do update set first_name = excluded.first_name returning *`,
  [user.id, (user.first_name ?? '').slice(0, 64), user.language_code === 'ru' ? 'ru' : 'kk']))!;
}
