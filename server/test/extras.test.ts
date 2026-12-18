// Новости, вечерняя скидка и добавки
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { after, before, beforeEach, test } from 'node:test';
import pg from 'pg';
import { ADMIN_URL, type Env, setup } from './helpers.ts';
import { isEvening, minutesToClose } from '../src/hours.ts';
import { createPool, migrate } from '../src/db.ts';
import { promo, seed } from '../src/menu.ts';
import { createOrder, type NewOrder } from '../src/orders.ts';

let env: Env, barista: Awaited<ReturnType<Env['panel']>>, manager: Awaited<ReturnType<Env['panel']>>;
before(async () => { env = await setup(); barista = await env.panel(); manager = await env.panel('manager'); });
after(() => env.close());

const EVENING = { on: true, percent: 20, from: '20:00', cats: ['crois', 'dess', 'food'] };
const expectError = (r: { status: number; body: any }, code: string, status = 409) => { assert.equal(r.body.error, code); assert.equal(r.status, status); };
const astana = (time: string) => new Date(`2026-12-18T${time}:00+05:00`);
const line = (id: string, size = '', over: object = {}) => ({ id, size, decaf: false, n: 1, ...over });
const orderAt = (customer: number, at: Date, lines: NewOrder['lines'], total: number, over: Partial<NewOrder> = {}) =>
  createOrder(env.pool, customer, { key: randomUUID(), branch: 'b1', inMinutes: 0, useGift: false, lines, total, ...over }, at);
const fails = (p: Promise<unknown>, code: string, extra: object = {}) => assert.rejects(p, (e: any) => { assert.equal(e.code, code); for (const [k, v] of Object.entries(extra)) assert.deepEqual(e.extra[k], v); return true; });
const allOn = () => env.pool.query('update addons set active = true');

beforeEach(async () => {
  await env.pool.query('delete from addon_stop');
  await env.pool.query('update addons set active = false');
  assert.equal((await manager.put('/evening', EVENING)).status, 200);
  await barista.get('/board');
});

test('вечер: граница 20:00, закрытие и смена за полночь', () => {
  const day = Array(7).fill(['08:00', '22:00']), night = Array(7).fill(['10:00', '02:00']);
  assert.deepEqual(['19:59', '20:00', '21:59', '22:00', '07:00'].map((t) => isEvening(day, '20:00', astana(t))), [false, true, true, false, false]);
  assert.deepEqual(['19:59', '20:00', '23:59', '00:00', '01:59', '02:00', '10:00'].map((t) => isEvening(night, '20:00', astana(t))), [false, true, true, true, true, false, false]);
  assert.deepEqual(['23:00', '00:29', '00:30'].map((t) => isEvening(night, '00:30', astana(t))), [false, false, true]);
  assert.equal(minutesToClose(night, astana('01:30')), 30);
  assert.equal(isEvening(Array(7).fill(null), '20:00', astana('21:00')), false);
});

test('скидка действует с 20:00 только на выбранные разделы, сумму считает сервер', async () => {
  const g = await env.guest();
  // Круассан 900 и сытная еда 890 со скидкой, латте и сырники без неё
  const lines = [line('cr1', '', { n: 2 }), line('f3'), line('latte', '350'), line('s3')];
  const full = 1800 + 890 + 950 + 1100, cut = 1440 + 712 + 950 + 1100;
  assert.equal((await orderAt(g.id, astana('19:59'), lines, full)).total, full);
  await fails(orderAt(g.id, astana('20:00'), lines, full), 'total_changed', { total: cut });
  await fails(orderAt(g.id, astana('19:59'), lines, cut), 'total_changed', { total: full });
  const o = await orderAt(g.id, astana('20:00'), lines, cut);
  assert.deepEqual([o.subtotal, o.promo, o.gift, o.total], [full, full - cut, 0, cut]);
  assert.deepEqual(o.lines.map((l: any) => [l.price, l.discount]), [[900, 180], [890, 178], [950, 0], [1100, 0]]);
  const seen = (await barista.get('/board')).body.orders.find((x: any) => x.id === o.id);
  assert.equal(seen.promo, full - cut);
});

test('время выдачи на скидку не влияет', async () => {
  const g = await env.guest();
  assert.equal((await orderAt(g.id, astana('19:45'), [line('cr1')], 900, { inMinutes: 30 })).total, 900);
});

test('скидку меняет и выключает только управляющий', async () => {
  const g = await env.guest();
  expectError(await barista.put('/evening', EVENING), 'forbidden', 403);
  for (const bad of [{ percent: 0 }, { percent: 100 }, { from: '25:00' }, { cats: ['нет'] }, { cats: [] }]) expectError(await manager.put('/evening', { ...EVENING, ...bad }), 'bad_request', 400);
  await manager.put('/evening', { on: true, percent: 50, from: '18:00', cats: ['dess'] });
  assert.equal((await orderAt(g.id, astana('18:30'), [line('d1'), line('cr1')], 450 + 900)).promo, 450);
  await manager.put('/evening', { ...EVENING, on: false });
  assert.equal((await orderAt(g.id, astana('21:00'), [line('cr1')], 900)).promo, 0);
  assert.equal((await g.get('/state')).body.promo, null);
});

test('скидка приходит отдельно от меню и зависит от часов кофейни', async () => {
  const g = await env.guest(), s = (await g.get('/state')).body;
  assert.deepEqual([s.promo.percent, s.promo.from, s.promo.cats], [20, '20:00', EVENING.cats]);
  await manager.put('/evening', { ...EVENING, percent: 30 });
  const next = (await g.get('/state?rev=' + s.rev)).body;
  assert.equal(next.menu, undefined);
  assert.equal(next.promo.percent, 30);
  const hours = Array(7).fill(['08:00', '22:00']) as [string, string][];
  assert.equal((await promo(env.pool, hours, astana('22:30')))!.now, false);
  assert.equal((await promo(env.pool, hours, astana('21:30')))!.now, true);
});

test('добавки скрыты, пока управляющий не подтвердил цену', async () => {
  const g = await env.guest(), withOat = [line('latte', '350', { addons: ['oat'] })];
  const before = (await g.get('/state')).body.menu;
  assert.deepEqual([before.addons, before.items.find((i: any) => i.id === 'latte').addons], [[], []]);
  await fails(orderAt(g.id, astana('12:00'), withOat, 1250), 'menu_changed');

  const { body } = await manager.get('/menu'), oat = body.addons.find((a: any) => a.id === 'oat');
  const fits = body.items.filter((i: any) => i.addons.includes('oat')).map((i: any) => i.id);
  assert.ok(fits.includes('latte') && !fits.includes('americano') && !fits.includes('bumble'));
  const save = { grp: oat.grp, kk: oat.kk, ru: oat.ru, price: 350, active: true, items: fits };
  expectError(await barista.put('/addons/oat', save), 'forbidden', 403);
  expectError(await manager.put('/addons/oat', { ...save, price: 0 }), 'bad_request', 400);
  assert.equal((await manager.put('/addons/oat', save)).status, 200);
  assert.deepEqual((await g.get('/state')).body.menu.items.find((i: any) => i.id === 'latte').addons, ['oat']);

  const o = await orderAt(g.id, astana('12:00'), withOat, 1300);
  assert.deepEqual(o.lines[0].addons, [{ id: 'oat', kk: 'Сұлы сүті', ru: 'Овсяное молоко', price: 350 }]);
  await manager.put('/addons/oat', { ...save, price: 300 });
  assert.equal((await g.get('/orders')).body[0].lines[0].addons[0].price, 350, 'в старом заказе цена прежняя');
});

test('добавки: неподходящая, из стоп-листа и два молока не проходят', async () => {
  await allOn();
  const g = await env.guest(), at = astana('12:00');
  await fails(orderAt(g.id, at, [line('americano', '350', { addons: ['oat'] })], 1100), 'menu_changed');
  await fails(orderAt(g.id, at, [line('latte', '350', { addons: ['нет'] })], 950), 'menu_changed');
  await fails(orderAt(g.id, at, [line('latte', '350', { addons: ['oat', 'almond'] })], 1550), 'bad_request');
  expectError(await g.order({ lines: [line('latte', '350', { addons: ['oat', 'oat'] })], total: 1550 }), 'bad_request', 400);
  await barista.post('/addon-stop', { addon: 'vanilla', on: true });
  await fails(orderAt(g.id, at, [line('latte', '350', { addons: ['vanilla'] })], 1150), 'stopped', { items: ['vanilla'] });
  assert.equal((await g.get('/state')).body.menu.addons.find((a: any) => a.id === 'vanilla').stop, true);
  await barista.post('/addon-stop', { addon: 'vanilla', on: false });
  const o = await orderAt(g.id, at, [line('latte', '350', { n: 2, addons: ['shot', 'oat', 'vanilla'] })], 2 * (950 + 300 + 200 + 250));
  assert.deepEqual(o.lines[0].addons.map((a: any) => a.id), ['oat', 'vanilla', 'shot']);
});

test('подарочный кофе бесплатен без добавок', async () => {
  await allOn();
  const g = await env.guest(); await g.give(6);
  const o = await orderAt(g.id, astana('12:00'), [line('latte', '350', { addons: ['oat'] })], 300, { useGift: true });
  assert.deepEqual([o.subtotal, o.gift, o.total], [1250, 950, 300]);
});

test('подарок и вечерняя скидка в одном заказе', async () => {
  await manager.put('/evening', { ...EVENING, cats: ['coffee', 'crois'] });
  const g = await env.guest(); await g.give(6);
  const o = await orderAt(g.id, astana('20:30'), [line('latte', '350'), line('cr1')], 720, { useGift: true });
  assert.deepEqual([o.subtotal, o.promo, o.gift, o.total], [1850, 370, 760, 720]);
});

test('«как обычно» помнит добавки', async () => {
  await allOn();
  const g = await env.guest(), o = await orderAt(g.id, new Date(), [line('latte', '350', { addons: ['oat'] })], 1250);
  await barista.finish(o.id);
  assert.deepEqual((await g.get('/state')).body.usual, [line('latte', '350', { addons: ['oat'] })]);
});

test('новости: гость видит опубликованные в их дни, правит только управляющий', async () => {
  const g = await env.guest(), ids = async () => (await g.get('/state')).body.menu.news.map((n: any) => n.id);
  assert.deepEqual(await ids(), ['evening', 'nova', 'cat', 'seventh']);
  expectError(await barista.get('/news'), 'forbidden', 403);
  const { news, pictures } = (await manager.get('/news')).body;
  const base = { titleKk: 'Жаңа', titleRu: 'Новое', textKk: 'Мәтін', textRu: 'Текст', img: pictures[0], link: 'menu:coffee', branch: null, evening: false, published: true, startsOn: null as string | null, endsOn: null as string | null };
  expectError(await barista.post('/news', base), 'forbidden', 403);
  expectError(await barista.del('/news/cat'), 'forbidden', 403);
  for (const bad of [{ img: 'https://чужой.сайт/x.png' }, { link: 'https://чужой.сайт' }, { link: 'menu:нет' }, { branch: 'b9' }, { titleRu: ' ' }, { startsOn: 'вчера' }]) expectError(await manager.post('/news', { ...base, ...bad }), 'bad_request', 400);
  expectError(await manager.post('/news', { ...base, startsOn: '2026-12-31', endsOn: '2026-12-01' }), 'bad_dates', 400);

  const { id } = (await manager.post('/news', base)).body;
  assert.equal((await ids())[0], id, 'новая новость первая');
  const visible = async (over: object) => { assert.equal((await manager.put('/news/' + id, { ...base, ...over })).status, 200); return (await ids()).includes(id); };
  const shift = (days: number) => new Date(Date.now() + 5 * 3600_000 + days * 86400_000).toISOString().slice(0, 10);
  assert.equal(await visible({ published: false }), false);
  assert.equal(await visible({ startsOn: shift(1) }), false);
  assert.equal(await visible({ endsOn: shift(-1) }), false);
  assert.equal(await visible({ startsOn: shift(0), endsOn: shift(0) }), true);

  await manager.post('/news/seventh/top');
  assert.equal((await ids())[0], 'seventh');
  await manager.del('/news/' + id); await manager.del('/news/cat');
  await seed(env.pool);
  assert.deepEqual((await ids()).sort(), ['evening', 'nova', 'seventh'], 'удалённая новость не возвращается после перезапуска');
  assert.equal(news.length, 4);
});

test('обновление базы, в которой уже есть меню и заказ', async () => {
  const name = 'qara_test_' + randomBytes(6).toString('hex'), admin = new pg.Client({ connectionString: ADMIN_URL });
  await admin.connect(); await admin.query(`create database ${name}`);
  const url = new URL(ADMIN_URL); url.pathname = '/' + name;
  const pool = createPool(url.toString());
  try {
    const { readFile } = await import('node:fs/promises');
    await pool.query(await readFile(new URL('../migrations/001_init.sql', import.meta.url), 'utf8'));
    await pool.query(`create table migrations (name text primary key, applied_at timestamptz not null default now()); insert into migrations (name) values ('001_init.sql');
      insert into locations (id, kk, ru, short_kk, short_ru, hours) values ('b1','a','a','a','a','[]'), ('b2','a','a','a','a','[]'), ('b4','a','a','a','a','[]');
      insert into categories (id, kk, ru, img, color) values ('coffee','Кофе','Кофе','x','LI');
      insert into items (id, category_id, kk, ru, img, color) values ('latte','coffee','Латте','Латте','x','LI');
      insert into customers (telegram_id) values (1);
      insert into orders (number, customer_id, location_id, subtotal, gift_discount, total, request_key) values (101, 1, 'b1', 1900, 950, 950, 'k');
      insert into order_lines (order_id, pos, item_id, kk, ru, size, decaf, qty, price, stamp) select id, 0, 'latte', 'Латте', 'Латте', '350', false, 2, 950, true from orders`);
    await migrate(pool); await seed(pool); await seed(pool);
    const { rows: [o] } = await pool.query(`select o.total, o.promo_discount, l.discount, l.addons from orders o join order_lines l on l.order_id = o.id`);
    assert.deepEqual(o, { total: 950, promo_discount: 0, discount: 0, addons: [] });
    assert.deepEqual((await pool.query(`select (select count(*)::int from news) as news, (select count(*)::int from addons where not active) as addons, (select count(*)::int from items) as items, (select count(*)::int from item_addons) as links`)).rows, [{ news: 4, addons: 7, items: 1, links: 7 }]);
  } finally { await pool.end(); await admin.query(`drop database ${name} with (force)`); await admin.end(); }
});
