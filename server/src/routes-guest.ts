import type { FastifyInstance, FastifyRequest } from 'fastify';
import type pg from 'pg';
import { type Customer, customerByToken, openSession, upsertTelegramCustomer } from './auth.ts';
import { config, CONSENT_VERSION, PREP_MINUTES } from './config.ts';
import { one, tx } from './db.ts';
import { AppError } from './errors.ts';
import { branches, location, menu, promo } from './menu.ts';
import { ACTIVE, createOrder, currentOrders, moveOrder, type NewOrder, orderHistory, stampBalance, usualLines } from './orders.ts';
import { normalizePhone, verifyInitData } from './telegram.ts';

const str = (max: number) => ({ type: 'string', maxLength: max });
const body = (properties: Record<string, unknown>, required: string[] = []) => ({ schema: { body: { type: 'object', additionalProperties: false, properties, required } } });
const idParam = { type: 'object', properties: { id: { type: 'string', format: 'uuid' } } };

export const guestRoutes = (pool: pg.Pool) => async (app: FastifyInstance) => {
  const me = async (req: FastifyRequest): Promise<Customer> => {
    const token = /^Bearer (\S+)$/.exec(req.headers.authorization ?? '')?.[1];
    const c = token && await customerByToken(pool, token);
    if (!c) throw new AppError('unauthorized', 401);
    return c;
  };

  app.post<{ Body: { initData?: string; dev?: number } }>('/login', {
    ...body({ initData: str(8192), dev: { type: 'integer', minimum: 1, maximum: 1000 } }),
    config: { rateLimit: { max: 60, timeWindow: '1 minute' } }
  }, async (req) => {
    const user = config.devLogin && req.body.dev
      ? { id: -req.body.dev, first_name: 'Тест ' + req.body.dev, language_code: 'ru' } // отрицательных id у людей в Telegram нет
      : verifyInitData(req.body.initData ?? '', config.botToken);
    if (!user) throw new AppError('bad_signature', 401);
    const c = await upsertTelegramCustomer(pool, user);
    return { token: await openSession(pool, { customer: c.id }, 7 * 24) };
  });

  // Всё, что нужно экранам. Приложение опрашивает этот адрес; меню приходит, только если изменилось.
  app.get<{ Querystring: { rev?: string; branch?: string } }>('/state', async (req) => {
    const c = await me(req), now = new Date();
    const shops = await branches(pool, now, PREP_MINUTES);
    const wanted = [req.query.branch, c.location_id].map((id) => shops.find((b) => b.id === id && b.state !== 'soon')).find(Boolean);
    const branch = (wanted ?? shops.find((b) => b.state !== 'soon') ?? shops[0]!).id;
    const m = await menu(pool, branch);
    return {
      branch, branches: shops, rev: m.rev, menu: m.rev === req.query.rev ? undefined : m,
      promo: await promo(pool, (await location(pool, branch))!.hours, now),
      me: { name: c.first_name, phone: c.phone ? '•• ' + c.phone.slice(-4) : null, lang: c.lang, consent: !!c.consent_at, botBlocked: c.bot_blocked },
      stamps: await stampBalance(pool, c.id), usual: await usualLines(pool, c.id), orders: await currentOrders(pool, c.id),
      hasOrders: !!await one(pool, 'select 1 from orders where customer_id = $1 limit 1', [c.id]),
      privacyUrl: config.privacyUrl, dev: config.devLogin
    };
  });

  app.post<{ Body: { lang?: string; consent?: boolean; canWrite?: boolean; branch?: string } }>('/me',
    body({ lang: { enum: ['kk', 'ru'] }, consent: { const: true }, canWrite: { const: true }, branch: str(32) }), async (req) => {
      const c = await me(req), b = req.body;
      await pool.query(`update customers set lang = coalesce($2, lang),
          consent_at = case when $3 then now() else consent_at end, consent_version = case when $3 then $4 else consent_version end,
          bot_blocked = bot_blocked and not $5,
          location_id = coalesce((select id from locations where id = $6 and active), location_id) where id = $1`,
      [c.id, b.lang ?? null, !!b.consent, CONSENT_VERSION, !!b.canWrite, b.branch ?? null]);
      return { ok: true };
    });

  if (config.devLogin) {
    app.post<{ Body: { phone: string } }>('/dev-phone', body({ phone: str(20) }, ['phone']), async (req) => {
      const c = await me(req);
      await pool.query('update customers set phone = $2 where id = $1', [c.id, normalizePhone(req.body.phone)]);
      return { ok: true };
    });
  }

  app.post<{ Body: NewOrder }>('/orders', {
    ...body({
      key: { type: 'string', minLength: 16, maxLength: 64 }, branch: str(32), inMinutes: { enum: [0, 15, 30] },
      total: { type: 'integer', minimum: 0 }, useGift: { type: 'boolean' },
      lines: {
        type: 'array', minItems: 1, maxItems: 20,
        items: { type: 'object', additionalProperties: false, required: ['id', 'size', 'decaf', 'n'], properties: { id: str(32), size: str(16), decaf: { type: 'boolean' }, n: { type: 'integer', minimum: 1, maximum: 20 }, addons: { type: 'array', maxItems: 10, uniqueItems: true, items: str(32) } } }
      }
    }, ['key', 'branch', 'inMinutes', 'total', 'useGift', 'lines']),
    config: { rateLimit: { max: 20, timeWindow: '1 minute' } }
  }, async (req) => createOrder(pool, (await me(req)).id, req.body));

  app.get('/orders', async (req) => orderHistory(pool, (await me(req)).id));

  app.post<{ Params: { id: string } }>('/orders/:id/cancel', { schema: { params: idParam } },
    async (req) => moveOrder(pool, req.params.id, 'cancelled', { customer: (await me(req)).id }));

  // Удаление личных данных: заказы остаются в учёте кофейни, но без имени, телефона и Telegram
  app.delete('/me', async (req) => {
    const { id } = await me(req);
    await tx(pool, async (c) => {
      await c.query('select 1 from customers where id = $1 for update', [id]);
      if (await one(c, 'select 1 from orders where customer_id = $1 and status = any($2)', [id, ACTIVE])) throw new AppError('has_active_orders');
      await c.query('delete from outbox where customer_id = $1', [id]);
      await c.query('delete from sessions where customer_id = $1', [id]);
      await c.query(`update customers set telegram_id = null, phone = null, first_name = '', deleted_at = now() where id = $1`, [id]);
    });
    return { ok: true };
  });
};
