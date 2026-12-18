import { createHmac, randomBytes, randomUUID } from 'node:crypto';
import pg from 'pg';

export const BOT_TOKEN = '123456:TEST';
process.env.BOT_TOKEN = BOT_TOKEN;
process.env.LOG_LEVEL = 'silent';
process.env.APP_URL = 'https://qara.test/app';
delete process.env.DEV_LOGIN;

export const ADMIN_URL = process.env.TEST_DATABASE_URL || 'postgres://qara:qara@127.0.0.1:54329/qara';

/** Подписывает данные запуска так же, как это делает Telegram */
export function sign(user: object, authDate = Math.floor(Date.now() / 1000), token = BOT_TOKEN) {
  const p = new URLSearchParams({ auth_date: String(authDate), query_id: 'q', user: JSON.stringify(user) });
  const text = [...p].map(([k, v]) => `${k}=${v}`).sort().join('\n');
  const secret = createHmac('sha256', 'WebAppData').update(token).digest();
  p.set('hash', createHmac('sha256', secret).update(text).digest('hex'));
  return p.toString();
}

export async function setup() {
  // Отдельная пустая база на каждый файл тестов
  const name = 'qara_test_' + randomBytes(6).toString('hex');
  const admin = new pg.Client({ connectionString: ADMIN_URL });
  await admin.connect();
  await admin.query(`create database ${name}`);
  const url = new URL(ADMIN_URL);
  url.pathname = '/' + name;

  const { createPool, migrate } = await import('../src/db.ts');
  const { saveSetting, seed } = await import('../src/menu.ts');
  const { buildApp } = await import('../src/app.ts');
  const { hashPin } = await import('../src/auth.ts');
  const { claimDevice, createDeviceCode } = await import('../src/staff.ts');
  const pool = createPool(url.toString());
  await migrate(pool);
  await seed(pool);
  // Тест не зависит от времени суток: кофейня открыта круглосуточно
  await pool.query(`update locations set hours = '[["00:00","24:00"],["00:00","24:00"],["00:00","24:00"],["00:00","24:00"],["00:00","24:00"],["00:00","24:00"],["00:00","24:00"]]'`);
  // По той же причине выключена вечерняя скидка: её проверяет extras.test.ts с заданным временем
  await saveSetting(pool, 'evening', { on: false, percent: 20, from: '20:00', cats: [] });
  const app = await buildApp(pool);

  const call = async (method: 'GET' | 'POST' | 'PUT' | 'DELETE', path: string, headers: Record<string, string>, payload?: object) => {
    const r = await app.inject({ method, url: path, headers, ...(payload ? { payload } : {}) });
    return { status: r.statusCode, body: r.json(), cookies: r.cookies as { name: string; value: string }[] };
  };

  let tg = 1000;
  async function guest(over: { phone?: string | null; consent?: boolean } = {}) {
    const telegramId = ++tg;
    const { body } = await call('POST', '/api/login', {}, { initData: sign({ id: telegramId, first_name: 'Гость', language_code: 'ru' }) });
    const { id } = (await pool.query('select id from customers where telegram_id = $1', [telegramId])).rows[0];
    await pool.query('update customers set phone = $2, consent_at = $3 where id = $1', [id, over.phone === undefined ? '+77011234567' : over.phone, over.consent === false ? null : new Date()]);
    const auth = { authorization: 'Bearer ' + body.token };
    return {
      id: id as number, telegramId,
      get: (p: string) => call('GET', '/api' + p, auth),
      post: (p: string, b?: object) => call('POST', '/api' + p, auth, b),
      del: (p: string) => call('DELETE', '/api' + p, auth),
      order: (over: object = {}) => call('POST', '/api/orders', auth, {
        key: randomUUID(), branch: 'b1', inMinutes: 0, total: 950, useGift: false, lines: [{ id: 'latte', size: '350', decaf: false, n: 1 }], ...over
      }),
      stamps: async () => (await call('GET', '/api/state', auth)).body.stamps as number,
      give: (n: number) => pool.query(`insert into stamp_ledger (customer_id, kind, delta) values ($1, 'earn', $2)`, [id, n])
    };
  }

  async function panel(role: 'barista' | 'manager' = 'barista', shop = 'b1') {
    const pin = '4821';
    const { id } = (await pool.query('insert into staff (name, role, pin_hash) values ($1,$2,$3) returning id', ['Сотрудник ' + role, role, await hashPin(pin)])).rows[0];
    const device = await claimDevice(pool, await createDeviceCode(pool, shop));
    const login = await call('POST', '/staff-api/login', { cookie: 'qara_device=' + device }, { staffId: id, pin });
    const cookie = `qara_device=${device}; qara_staff=${login.cookies.find((c) => c.name === 'qara_staff')!.value}`;
    const p = {
      id: id as number, device,
      get: (u: string) => call('GET', '/staff-api' + u, { cookie }),
      post: (u: string, b?: object) => call('POST', '/staff-api' + u, { cookie }, b),
      put: (u: string, b: object) => call('PUT', '/staff-api' + u, { cookie }, b),
      del: (u: string) => call('DELETE', '/staff-api' + u, { cookie }),
      move: (orderId: string, to: string, reason?: string) => call('POST', `/staff-api/orders/${orderId}/status`, { cookie }, { to, ...(reason ? { reason } : {}) }),
      finish: async (orderId: string) => { for (const s of ['accepted', 'in_progress', 'ready', 'picked_up']) { const r = await p.move(orderId, s); if (r.status !== 200) throw new Error(s + ': ' + JSON.stringify(r.body)); } }
    };
    await p.get('/board'); // панель на связи
    return p;
  }

  const close = async () => {
    await app.close();
    await pool.end();
    await admin.query(`drop database ${name} with (force)`);
    await admin.end();
  };
  return { pool, app, call, guest, panel, close };
}
export type Env = Awaited<ReturnType<typeof setup>>;
