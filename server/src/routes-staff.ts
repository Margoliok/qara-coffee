import { randomBytes } from 'node:crypto';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import type pg from 'pg';
import { type Device, deviceByToken, hashPin, sha, type Staff, staffByToken } from './auth.ts';
import { config } from './config.ts';
import { NEWS_PICS } from '../../js/demo-data.js';
import { type Db, one, rows, tx } from './db.ts';
import { AppError } from './errors.ts';
import { endOfDay, startOfDay, TIME, validHours } from './hours.ts';
import { addons, allNews, categories, type Evening, evening, items, location, locations, saveSetting, season, SEASONS, shopState, type Variant } from './menu.ts';
import { board, closedOrders, moveOrder, type Status } from './orders.ts';
import { claimDevice, createDeviceCode, loginStaff, logAction, STAFF_HOURS, staffNames } from './staff.ts';
import { REASONS } from './texts.ts';

const body = (properties: Record<string, unknown>, required = Object.keys(properties)) => ({ schema: { body: { type: 'object', additionalProperties: false, properties, required } } });
const name = { type: 'string', minLength: 1, maxLength: 80, pattern: '\\S' };
const pinRule = { type: 'string', pattern: '^\\d{4,6}$' };
const price = { type: 'integer', minimum: 1, maximum: 1_000_000 };
const numId = { type: 'object', properties: { id: { type: 'integer' } } };
const cookieBase = { path: '/staff-api', httpOnly: true, sameSite: 'strict', secure: config.production } as const;

interface ItemInput { cat: string; kk: string; ru: string; stamp: boolean; active: boolean; variants: Variant[] }
const itemBody = body({
  cat: { type: 'string', maxLength: 32 }, kk: name, ru: name, stamp: { type: 'boolean' }, active: { type: 'boolean' },
  variants: {
    type: 'array', minItems: 1, maxItems: 6,
    items: { type: 'object', additionalProperties: false, required: ['size', 'price', 'decaf'], properties: { size: { type: 'string', maxLength: 8, pattern: '^(|s|\\d{2,4})$' }, price, decaf: { anyOf: [{ type: 'null' }, price] } } }
  }
});

interface AddonInput { grp: string; kk: string; ru: string; price: number; active: boolean; items: string[] }
const addonBody = body({ grp: { enum: ['milk', 'extra'] }, kk: name, ru: name, price, active: { type: 'boolean' }, items: { type: 'array', maxItems: 500, uniqueItems: true, items: { type: 'string', maxLength: 32 } } });

interface NewsInput {
  titleKk: string; titleRu: string; textKk: string; textRu: string; img: string; link: string; branch: string | null;
  evening: boolean; published: boolean; startsOn: string | null; endsOn: string | null;
}
const longText = { type: 'string', minLength: 1, maxLength: 600, pattern: '\\S' };
const day = { anyOf: [{ type: 'null' }, { type: 'string', format: 'date' }] };
const newsBody = body({
  titleKk: name, titleRu: name, textKk: longText, textRu: longText, img: { type: 'string', maxLength: 80 }, link: { type: 'string', maxLength: 40 },
  branch: { anyOf: [{ type: 'null' }, { type: 'string', maxLength: 32 }] }, evening: { type: 'boolean' }, published: { type: 'boolean' }, startsOn: day, endsOn: day
});

export const staffRoutes = (pool: pg.Pool) => async (app: FastifyInstance) => {
  const getDevice = async (req: FastifyRequest): Promise<Device> => {
    const d = req.cookies.qara_device && await deviceByToken(pool, req.cookies.qara_device);
    if (!d) throw new AppError('no_device', 401);
    return d;
  };
  const getStaff = async (req: FastifyRequest): Promise<{ device: Device; staff: Staff }> => {
    const device = await getDevice(req);
    const staff = req.cookies.qara_staff && await staffByToken(pool, req.cookies.qara_staff, device.id);
    if (!staff) throw new AppError('no_staff', 401);
    return { device, staff };
  };
  const getManager = async (req: FastifyRequest) => {
    const who = await getStaff(req);
    if (who.staff.role !== 'manager') throw new AppError('forbidden', 403);
    return who;
  };

  // ───── Вход ─────
  app.post<{ Body: { code: string } }>('/device', {
    ...body({ code: { type: 'string', maxLength: 16 } }), config: { rateLimit: { max: 10, timeWindow: '1 minute' } }
  }, async (req, reply) => {
    reply.setCookie('qara_device', await claimDevice(pool, req.body.code), { ...cookieBase, maxAge: 365 * 24 * 3600 });
    return { ok: true };
  });

  app.get('/session', async (req) => {
    const device = await getDevice(req);
    const shop = (await location(pool, device.location_id))!;
    const staff = req.cookies.qara_staff ? await staffByToken(pool, req.cookies.qara_staff, device.id) : undefined;
    return { shop: shop.ru, staff: staff ?? null, names: staff ? [] : await staffNames(pool) };
  });

  app.post<{ Body: { staffId: number; pin: string } }>('/login', {
    ...body({ staffId: { type: 'integer' }, pin: pinRule }), config: { rateLimit: { max: 20, timeWindow: '1 minute' } }
  }, async (req, reply) => {
    const token = await loginStaff(pool, await getDevice(req), req.body.staffId, req.body.pin);
    reply.setCookie('qara_staff', token, { ...cookieBase, maxAge: STAFF_HOURS * 3600 });
    return { ok: true };
  });

  app.post('/logout', async (req, reply) => {
    const { device, staff } = await getStaff(req);
    await pool.query('delete from sessions where token_hash = $1', [sha(req.cookies.qara_staff!)]);
    await logAction(pool, staff.id, device.id, 'logout');
    reply.clearCookie('qara_staff', cookieBase);
    return { ok: true };
  });

  // ───── Заказы ─────
  // Опрос доски заодно отмечает, что панель на связи: без него кофейня не принимает заказы
  app.get('/board', async (req) => {
    const { device, staff } = await getStaff(req), now = new Date();
    await pool.query('update devices set last_seen_at = now() where id = $1', [device.id]);
    const shop = (await location(pool, device.location_id))!;
    return { now, state: shopState(shop, now), pausedUntil: shop.paused_until, orders: await board(pool, shop.id), role: staff.role };
  });

  app.get('/closed', async (req) => closedOrders(pool, (await getStaff(req)).device.location_id, startOfDay(new Date())));

  app.post<{ Params: { id: string }; Body: { to: Status; reason?: string } }>('/orders/:id/status', {
    schema: {
      ...body({ to: { enum: ['accepted', 'in_progress', 'ready', 'picked_up', 'rejected', 'no_show'] }, reason: { enum: Object.keys(REASONS) } }, ['to']).schema,
      params: { type: 'object', properties: { id: { type: 'string', format: 'uuid' } } }
    }
  }, async (req) => {
    const { device, staff } = await getStaff(req), { to, reason } = req.body;
    if (to === 'rejected' && !reason) throw new AppError('reason_required', 400);
    return moveOrder(pool, req.params.id, to, { staff: staff.id, location: device.location_id }, to === 'rejected' ? reason : null);
  });

  app.post<{ Body: { minutes: number } }>('/pause', body({ minutes: { enum: [0, 15, 30, 60, -1] } }), async (req) => {
    const { device, staff } = await getStaff(req), { minutes } = req.body, now = new Date();
    const until = minutes === 0 ? null : minutes === -1 ? endOfDay(now) : new Date(now.getTime() + minutes * 60_000);
    await pool.query('update locations set paused_until = $2 where id = $1', [device.location_id, until]);
    await logAction(pool, staff.id, device.id, 'pause', { minutes });
    return { pausedUntil: until };
  });

  // ───── Меню и стоп-лист ─────
  app.get('/menu', async (req) => {
    const { device, staff } = await getStaff(req);
    return { categories: await categories(pool), items: await items(pool, device.location_id, staff.role === 'manager'), addons: await addons(pool, device.location_id, staff.role === 'manager') };
  });

  app.post<{ Body: { item: string; on: boolean } }>('/stop', body({ item: { type: 'string', maxLength: 32 }, on: { type: 'boolean' } }), async (req) => {
    const { device, staff } = await getStaff(req), { item, on } = req.body;
    if (!await one(pool, 'select 1 from items where id = $1', [item])) throw new AppError('not_found', 404);
    await pool.query(on ? 'insert into stop_list (location_id, item_id) values ($1, $2) on conflict do nothing' : 'delete from stop_list where location_id = $1 and item_id = $2', [device.location_id, item]);
    await logAction(pool, staff.id, device.id, 'stop', { item, on });
    return { ok: true };
  });

  app.post<{ Body: { addon: string; on: boolean } }>('/addon-stop', body({ addon: { type: 'string', maxLength: 32 }, on: { type: 'boolean' } }), async (req) => {
    const { device, staff } = await getStaff(req), { addon, on } = req.body;
    if (!await one(pool, 'select 1 from addons where id = $1', [addon])) throw new AppError('not_found', 404);
    await pool.query(on ? 'insert into addon_stop (location_id, addon_id) values ($1, $2) on conflict do nothing' : 'delete from addon_stop where location_id = $1 and addon_id = $2', [device.location_id, addon]);
    await logAction(pool, staff.id, device.id, 'addon_stop', { addon, on });
    return { ok: true };
  });

  // ───── Управляющий ─────
  async function saveItem(c: pg.PoolClient, id: string, i: ItemInput) {
    if (new Set(i.variants.map((v) => v.size)).size !== i.variants.length) throw new AppError('same_sizes', 400);
    const updated = await one(c, 'update items set category_id = $2, kk = $3, ru = $4, stamp = $5, active = $6 where id = $1 returning id', [id, i.cat, i.kk.trim(), i.ru.trim(), i.stamp, i.active]);
    if (!updated) throw new AppError('not_found', 404);
    await c.query('delete from variants where item_id = $1', [id]);
    for (const [j, v] of i.variants.entries()) await c.query('insert into variants (item_id, size, price, decaf_price, sort) values ($1,$2,$3,$4,$5)', [id, v.size, v.price, v.decaf, j]);
  }

  app.put<{ Params: { id: string }; Body: ItemInput }>('/items/:id', itemBody, async (req) => {
    const { device, staff } = await getManager(req);
    await tx(pool, async (c) => {
      const before = await one(c, 'select json_agg(v) as v from variants v where item_id = $1', [req.params.id]);
      await saveItem(c, req.params.id, req.body);
      await logAction(c, staff.id, device.id, 'item', { id: req.params.id, before: before?.v, after: req.body });
    });
    return { ok: true };
  });

  app.post<{ Body: ItemInput }>('/items', itemBody, async (req) => {
    const { device, staff } = await getManager(req);
    const id = 'x' + randomBytes(5).toString('hex');
    await tx(pool, async (c) => {
      // Пока у позиции нет своего фото, берём картинку и цвет категории
      const made = await one(c, `insert into items (id, category_id, kk, ru, img, color, sort)
        select $1, id, $3, $4, img, color, 1000 from categories where id = $2 returning id`, [id, req.body.cat, req.body.kk, req.body.ru]);
      if (!made) throw new AppError('not_found', 404);
      await saveItem(c, id, req.body);
      await logAction(c, staff.id, device.id, 'item_new', { id, after: req.body });
    });
    return { id };
  });

  // ───── Добавки ─────
  async function saveAddon(c: pg.PoolClient, id: string, a: AddonInput) {
    const done = await one(c, 'update addons set grp = $2, kk = $3, ru = $4, price = $5, active = $6 where id = $1 returning id', [id, a.grp, a.kk.trim(), a.ru.trim(), a.price, a.active]);
    if (!done) throw new AppError('not_found', 404);
    await c.query('delete from item_addons where addon_id = $1', [id]);
    await c.query('insert into item_addons (item_id, addon_id) select id, $1 from items where id = any($2)', [id, a.items]);
  }

  app.put<{ Params: { id: string }; Body: AddonInput }>('/addons/:id', addonBody, async (req) => {
    const { device, staff } = await getManager(req);
    await tx(pool, async (c) => {
      const before = await one(c, 'select price, active from addons where id = $1', [req.params.id]);
      await saveAddon(c, req.params.id, req.body);
      await logAction(c, staff.id, device.id, 'addon', { id: req.params.id, before, after: req.body });
    });
    return { ok: true };
  });

  app.post<{ Body: AddonInput }>('/addons', addonBody, async (req) => {
    const { device, staff } = await getManager(req), id = 'a' + randomBytes(5).toString('hex'), a = req.body;
    await tx(pool, async (c) => {
      await c.query('insert into addons (id, grp, kk, ru, price, sort) values ($1,$2,$3,$4,$5,1000)', [id, a.grp, a.kk, a.ru, a.price]);
      await saveAddon(c, id, a);
      await logAction(c, staff.id, device.id, 'addon_new', { id, after: a });
    });
    return { id };
  });

  // ───── Новости ─────
  const pictures = async (db: Db) => [...new Set([...NEWS_PICS, ...(await rows(db, 'select img from categories union select img from items order by img')).map((r) => r.img as string)])];

  async function checkNews(n: NewsInput) {
    if (n.startsOn && n.endsOn && n.endsOn < n.startsOn) throw new AppError('bad_dates', 400);
    const cat = /^menu:(.+)$/.exec(n.link)?.[1];
    const known = ['', 'garden', 'places'].includes(n.link) || (cat && await one(pool, 'select 1 from categories where id = $1', [cat]));
    if (!known || !(await pictures(pool)).includes(n.img) || (n.branch && !await location(pool, n.branch))) throw new AppError('bad_request', 400);
  }
  const newsValues = (n: NewsInput) => [n.titleKk.trim(), n.titleRu.trim(), n.textKk.trim(), n.textRu.trim(), n.img, n.link, n.branch, n.evening, n.published, n.startsOn, n.endsOn];

  app.get('/news', async (req) => {
    await getManager(req);
    return {
      news: await allNews(pool), pictures: await pictures(pool), categories: await categories(pool),
      locations: (await locations(pool)).map((l) => ({ id: l.id, ru: l.ru })), evening: await evening(pool)
    };
  });

  app.post<{ Body: NewsInput }>('/news', newsBody, async (req) => {
    const { device, staff } = await getManager(req), id = 'n' + randomBytes(5).toString('hex');
    await checkNews(req.body);
    // Новая новость встаёт первой
    await pool.query(`insert into news (id, title_kk, title_ru, text_kk, text_ru, img, link, location_id, evening, published, starts_on, ends_on, sort)
      select $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12, coalesce(min(sort), 0) - 1 from news`, [id, ...newsValues(req.body)]);
    await logAction(pool, staff.id, device.id, 'news_new', { id, after: req.body });
    return { id };
  });

  app.put<{ Params: { id: string }; Body: NewsInput }>('/news/:id', newsBody, async (req) => {
    const { device, staff } = await getManager(req), { id } = req.params;
    await checkNews(req.body);
    const done = await one(pool, `update news set title_kk = $2, title_ru = $3, text_kk = $4, text_ru = $5, img = $6, link = $7, location_id = $8, evening = $9, published = $10, starts_on = $11, ends_on = $12
      where id = $1 returning id`, [id, ...newsValues(req.body)]);
    if (!done) throw new AppError('not_found', 404);
    await logAction(pool, staff.id, device.id, 'news', { id, after: req.body });
    return { ok: true };
  });

  app.post<{ Params: { id: string } }>('/news/:id/top', async (req) => {
    const { device, staff } = await getManager(req), { id } = req.params;
    if (!await one(pool, 'update news set sort = (select min(sort) - 1 from news) where id = $1 returning id', [id])) throw new AppError('not_found', 404);
    await logAction(pool, staff.id, device.id, 'news_top', { id });
    return { ok: true };
  });

  app.delete<{ Params: { id: string } }>('/news/:id', async (req) => {
    const { device, staff } = await getManager(req);
    const gone = await one(pool, 'delete from news where id = $1 returning *', [req.params.id]);
    if (!gone) throw new AppError('not_found', 404);
    await logAction(pool, staff.id, device.id, 'news_deleted', gone);
    return { ok: true };
  });

  // ───── Настройки ─────
  app.put<{ Body: Evening }>('/evening', body({
    on: { type: 'boolean' }, percent: { type: 'integer', minimum: 1, maximum: 90 }, from: { type: 'string', pattern: TIME },
    cats: { type: 'array', maxItems: 50, uniqueItems: true, items: { type: 'string', maxLength: 32 } }
  }), async (req) => {
    const { device, staff } = await getManager(req), b = req.body;
    const known = (await categories(pool)).map((c) => c.id);
    if (b.cats.some((c) => !known.includes(c)) || (b.on && !b.cats.length)) throw new AppError('bad_request', 400);
    await saveSetting(pool, 'evening', b);
    await logAction(pool, staff.id, device.id, 'evening', b);
    return { ok: true };
  });

  app.get('/settings', async (req) => {
    await getManager(req);
    const now = new Date();
    return {
      season: await season(pool), evening: await evening(pool), categories: await categories(pool),
      locations: (await locations(pool)).map((l) => ({ id: l.id, ru: l.ru, active: l.active, hours: l.hours, state: shopState(l, now) })),
      staff: await rows(pool, 'select id, name, role, active from staff order by active desc, name'),
      devices: await rows(pool, `select d.id, l.ru as shop, d.last_seen_at as "lastSeen" from devices d join locations l on l.id = d.location_id where d.token_hash is not null and not d.revoked order by d.id`)
    };
  });

  app.put<{ Body: { season: string } }>('/season', body({ season: { enum: SEASONS } }), async (req) => {
    const { device, staff } = await getManager(req);
    await saveSetting(pool, 'season', req.body.season);
    await logAction(pool, staff.id, device.id, 'season', req.body);
    return { ok: true };
  });

  app.put<{ Params: { id: string }; Body: { active: boolean; hours: unknown[] } }>('/locations/:id', body({ active: { type: 'boolean' }, hours: { type: 'array' } }), async (req) => {
    const { device, staff } = await getManager(req);
    if (!validHours(req.body.hours)) throw new AppError('bad_hours', 400);
    const done = await one(pool, 'update locations set active = $2, hours = $3 where id = $1 returning id', [req.params.id, req.body.active, JSON.stringify(req.body.hours)]);
    if (!done) throw new AppError('not_found', 404);
    await logAction(pool, staff.id, device.id, 'location', { id: req.params.id, ...req.body });
    return { ok: true };
  });

  app.post<{ Body: { name: string; role: string; pin: string } }>('/staff', body({ name, role: { enum: ['barista', 'manager'] }, pin: pinRule }), async (req) => {
    const { device, staff } = await getManager(req), b = req.body;
    const s = await one(pool, 'insert into staff (name, role, pin_hash) values ($1,$2,$3) returning id', [b.name.trim(), b.role, await hashPin(b.pin)]);
    await logAction(pool, staff.id, device.id, 'staff_new', { id: s!.id, name: b.name, role: b.role });
    return { id: s!.id };
  });

  app.put<{ Params: { id: number }; Body: { active?: boolean; pin?: string } }>('/staff/:id', {
    schema: { ...body({ active: { type: 'boolean' }, pin: pinRule }, []).schema, params: numId }
  }, async (req) => {
    const { device, staff } = await getManager(req), { active, pin } = req.body, { id } = req.params;
    if (id === staff.id && active === false) throw new AppError('self', 400);
    await tx(pool, async (c) => {
      await c.query('update staff set active = coalesce($2, active), pin_hash = coalesce($3, pin_hash) where id = $1', [id, active ?? null, pin ? await hashPin(pin) : null]);
      if (active === false || (pin && id !== staff.id)) await c.query('delete from sessions where staff_id = $1', [id]);
      await logAction(c, staff.id, device.id, 'staff', { id, active, pin: !!pin });
    });
    return { ok: true };
  });

  app.post<{ Body: { location: string } }>('/devices', body({ location: { type: 'string', maxLength: 32 } }), async (req) => {
    const { device, staff } = await getManager(req);
    if (!await location(pool, req.body.location)) throw new AppError('not_found', 404);
    await logAction(pool, staff.id, device.id, 'device_code', req.body);
    return { code: await createDeviceCode(pool, req.body.location) };
  });

  app.delete<{ Params: { id: number } }>('/devices/:id', { schema: { params: numId } }, async (req) => {
    const { device, staff } = await getManager(req), { id } = req.params;
    if (id === device.id) throw new AppError('self', 400);
    await pool.query('update devices set revoked = true where id = $1', [id]);
    await logAction(pool, staff.id, device.id, 'device_revoked', { id });
    return { ok: true };
  });
};
