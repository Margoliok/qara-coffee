import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, beforeEach, test } from 'node:test';
import { type Env, setup, sign } from './helpers.ts';
import { createBot, saveContact, sender } from '../src/bot.ts';
import { flushOutbox, type Outgoing, raiseAlerts, SendError } from '../src/outbox.ts';

let env: Env, barista: Awaited<ReturnType<Env['panel']>>;
before(async () => { env = await setup(); barista = await env.panel(); });
after(() => env.close());
beforeEach(async () => {
  await env.pool.query('delete from stop_list');
  await env.pool.query('update locations set paused_until = null');
  await barista.get('/board');
});

const LATTE = { id: 'latte', size: '350', decaf: false, n: 1 }; // 950
const CAPPUCCINO = { id: 'cappuccino', size: '350', decaf: false, n: 1 }; // 1000
const expectError = (r: { status: number; body: any }, code: string, status = 409) => { assert.equal(r.body.error, code); assert.equal(r.status, status); };

test('вход: без подписи и с подделкой нельзя, тестовый вход выключен', async () => {
  expectError(await env.call('POST', '/api/login', {}, { initData: 'user=%7B%22id%22%3A1%7D&hash=' + '0'.repeat(64) }), 'bad_signature', 401);
  expectError(await env.call('POST', '/api/login', {}, { dev: 1 }), 'bad_signature', 401);
  expectError(await env.call('GET', '/api/state', {}), 'unauthorized', 401);
  expectError(await env.call('GET', '/staff-api/board', {}), 'no_device', 401);
});

test('повторный вход попадает в тот же аккаунт', async () => {
  const g = await env.guest();
  await env.call('POST', '/api/login', {}, { initData: sign({ id: g.telegramId, first_name: 'Новое имя' }) });
  const { rows } = await env.pool.query('select first_name from customers where telegram_id = $1', [g.telegramId]);
  assert.deepEqual(rows, [{ first_name: 'Новое имя' }]);
});

test('контакт принимается только от его владельца', async () => {
  const g = await env.guest({ phone: null });
  expectError(await g.order(), 'phone_required');
  assert.equal(await saveContact(env.pool, { fromId: g.telegramId, contactUserId: 999, phone: '+77010000000' }), false);
  assert.equal(await saveContact(env.pool, { fromId: g.telegramId, contactUserId: undefined, phone: '+77010000000' }), false);
  expectError(await g.order(), 'phone_required');
  assert.equal(await saveContact(env.pool, { fromId: g.telegramId, contactUserId: g.telegramId, phone: '77015556677' }), true);
  assert.equal((await g.order()).status, 200);
});

test('без согласия на обработку данных заказать нельзя', async () => {
  const g = await env.guest({ consent: false });
  expectError(await g.order(), 'consent_required');
  await g.post('/me', { consent: true });
  assert.equal((await g.order()).status, 200);
});

test('сервер сам считает сумму: подмена цены не проходит', async () => {
  const g = await env.guest();
  const r = await g.order({ total: 1 });
  expectError(r, 'total_changed');
  assert.equal(r.body.total, 950);
  expectError(await g.order({ useGift: true, total: 0 }), 'total_changed'); // подарка нет
  expectError(await g.order({ lines: [{ ...LATTE, n: 0 }] }), 'bad_request', 400);
  expectError(await g.order({ lines: [{ ...LATTE, n: -3 }] }), 'bad_request', 400);
  expectError(await g.order({ lines: [{ ...LATTE, size: '999' }] }), 'menu_changed');
  expectError(await g.order({ lines: [{ id: 'cr1', size: '', decaf: true, n: 1 }], total: 900 }), 'menu_changed');
  const ok = await g.order({ lines: [{ ...LATTE, decaf: true, n: 2 }], total: 3200 });
  assert.equal(ok.body.total, 3200);
});

test('двойная отправка создаёт один заказ, в том числе одновременно', async () => {
  const g = await env.guest(), key = randomUUID();
  const all = await Promise.all([1, 2, 3, 4, 5].map(() => g.order({ key })));
  assert.equal(new Set(all.map((r) => r.body.id)).size, 1);
  assert.equal((await env.pool.query('select count(*)::int as n from orders where customer_id = $1', [g.id])).rows[0].n, 1);
});

test('не больше двух активных заказов', async () => {
  const g = await env.guest();
  const all = await Promise.all([1, 2, 3].map(() => g.order()));
  assert.deepEqual(all.map((r) => r.status).sort(), [200, 200, 409]);
});

test('стоп-лист, пауза, закрытая и неподключённая кофейня', async () => {
  const g = await env.guest();
  await barista.post('/stop', { item: 'latte', on: true });
  const r = await g.order();
  expectError(r, 'stopped');
  assert.deepEqual(r.body.items, ['latte']);
  await barista.post('/stop', { item: 'latte', on: false });

  await barista.post('/pause', { minutes: 15 });
  expectError(await g.order(), 'paused');
  await barista.post('/pause', { minutes: 0 });

  const { rows: [{ hours }] } = await env.pool.query(`select hours from locations where id = 'b1'`);
  await env.pool.query(`update locations set hours = '[null,null,null,null,null,null,null]' where id = 'b1'`);
  expectError(await g.order(), 'closed');
  await env.pool.query(`update locations set hours = $1 where id = 'b1'`, [JSON.stringify(hours)]);

  expectError(await g.order({ branch: 'b2' }), 'soon');
  expectError(await g.order({ branch: 'нет' }), 'unknown_branch', 400);
  assert.equal((await g.order()).status, 200);
});

test('панель пропала со связи: приём останавливается и восстанавливается сам', async () => {
  const g = await env.guest();
  await env.pool.query(`update devices set last_seen_at = now() - interval '2 minutes'`);
  expectError(await g.order(), 'offline');
  await barista.get('/board');
  assert.equal((await g.order()).status, 200);
});

test('статусы идут только вперёд, гость отменяет до приготовления', async () => {
  const g = await env.guest(), { id } = (await g.order()).body;
  expectError(await barista.move(id, 'picked_up'), 'bad_status');
  expectError(await barista.move(id, 'ready'), 'bad_status');
  assert.equal((await barista.move(id, 'accepted')).status, 200);
  assert.equal((await barista.move(id, 'accepted')).status, 200); // повторное нажатие безвредно
  assert.equal((await barista.move(id, 'in_progress')).status, 200);
  expectError(await g.post(`/orders/${id}/cancel`), 'bad_status');
  assert.equal((await barista.move(id, 'ready')).status, 200);
  expectError(await barista.move(id, 'rejected', 'stock'), 'bad_status');
  assert.equal((await barista.move(id, 'picked_up')).status, 200);
  expectError(await barista.move(id, 'no_show'), 'bad_status');

  const second = (await g.order()).body.id;
  assert.equal((await g.post(`/orders/${second}/cancel`)).body.status, 'cancelled');
  expectError(await barista.move(second, 'accepted'), 'bad_status');
  const { rows } = await env.pool.query('select to_status, staff_id from order_events where order_id = $1 order by id', [second]);
  assert.deepEqual(rows, [{ to_status: 'new', staff_id: null }, { to_status: 'cancelled', staff_id: null }]);
});

test('чужие заказы недоступны гостю и другой кофейне', async () => {
  const a = await env.guest(), b = await env.guest(), { id } = (await a.order()).body;
  expectError(await b.post(`/orders/${id}/cancel`), 'not_found', 404);
  assert.deepEqual((await b.get('/orders')).body, []);
  const other = await env.panel('barista', 'b2');
  expectError(await other.move(id, 'accepted'), 'not_found', 404);
  assert.deepEqual((await other.get('/board')).body.orders, []);
});

test('отказ бариста требует причину', async () => {
  const g = await env.guest(), { id } = (await g.order()).body;
  expectError(await barista.move(id, 'rejected'), 'reason_required', 400);
  assert.equal((await barista.move(id, 'rejected', 'stock')).body.reason, 'stock');
});

test('бонус начисляется при выдаче и один раз; выпечка не считается', async () => {
  const g = await env.guest();
  const { id } = (await g.order({ lines: [{ ...LATTE, n: 2 }, { id: 'cr1', size: '', decaf: false, n: 3 }], total: 1900 + 2700 })).body;
  for (const s of ['accepted', 'in_progress', 'ready']) await barista.move(id, s);
  assert.equal(await g.stamps(), 0);
  await Promise.all([1, 2, 3].map(() => barista.move(id, 'picked_up')));
  assert.equal(await g.stamps(), 2);
});

test('5 бонусов и 3 кофе: лишние 2 переходят в следующий круг', async () => {
  const g = await env.guest();
  await g.give(5);
  await barista.finish((await g.order({ lines: [{ ...LATTE, n: 3 }], total: 2850 })).body.id);
  assert.equal(await g.stamps(), 8);
  // Подарок забирает 6, подаренная чашка бонуса не даёт
  const r = await g.order({ lines: [LATTE, CAPPUCCINO], useGift: true, total: 1000 });
  assert.equal(r.body.gift, 950);
  assert.equal(await g.stamps(), 2);
  await barista.finish(r.body.id);
  assert.equal(await g.stamps(), 3);
});

test('подарок нельзя потратить в двух заказах сразу', async () => {
  const g = await env.guest();
  await g.give(6);
  const [a, b] = await Promise.all([1, 2].map(() => g.order({ useGift: true, total: 0 })));
  assert.deepEqual([a!.status, b!.status].sort(), [200, 409]);
  assert.equal(await g.stamps(), 0);
});

test('подарок возвращается при отмене, отказе и неявке, и только один раз', async () => {
  const g = await env.guest();
  await g.give(6);
  const gift = async () => { const r = await g.order({ useGift: true, total: 0 }); assert.equal(r.status, 200); assert.equal(await g.stamps(), 0); return r.body.id; };
  const a = await gift();
  await Promise.all([g.post(`/orders/${a}/cancel`), g.post(`/orders/${a}/cancel`)]);
  assert.equal(await g.stamps(), 6);
  await barista.move(await gift(), 'rejected', 'busy');
  assert.equal(await g.stamps(), 6);
  const c = await gift();
  for (const s of ['accepted', 'ready', 'no_show']) await barista.move(c, s);
  assert.equal(await g.stamps(), 6);
});

test('гость может не тратить подарок', async () => {
  const g = await env.guest();
  await g.give(7);
  const r = await g.order({ useGift: false });
  assert.equal(r.body.total, 950);
  assert.equal(await g.stamps(), 7);
});

test('состояние для экранов: меню приходит один раз, «как обычно» после первой покупки', async () => {
  const g = await env.guest();
  const first = (await g.get('/state')).body;
  assert.equal(first.menu.items.length, 32);
  assert.equal(first.branch, 'b1');
  assert.deepEqual(first.usual, []);
  assert.equal(first.me.phone, '•• 4567');
  assert.equal((await g.get('/state?rev=' + first.rev)).body.menu, undefined);
  await barista.post('/stop', { item: 'latte', on: true });
  const changed = (await g.get('/state?rev=' + first.rev)).body;
  assert.equal(changed.menu.items.find((i: any) => i.id === 'latte').stop, true);
  await barista.post('/stop', { item: 'latte', on: false });
  await barista.finish((await g.order()).body.id);
  assert.deepEqual((await g.get('/state')).body.usual, [{ ...LATTE, addons: [] }]);
});

test('панель: неверный PIN блокирует планшет, бариста не видит настройки', async () => {
  const p = await env.panel();
  const tryPin = (pin: string) => env.call('POST', '/staff-api/login', { cookie: 'qara_device=' + p.device }, { staffId: p.id, pin });
  for (let i = 0; i < 5; i++) expectError(await tryPin('0000'), 'bad_pin', 401);
  expectError(await tryPin('4821'), 'pin_locked', 429);
  expectError(await p.get('/settings'), 'forbidden', 403);
  expectError(await p.put('/season', { season: 'winter' }), 'forbidden', 403);
  expectError(await env.call('POST', '/staff-api/device', {}, { code: 'AAAAAAAA' }), 'bad_code', 401);
});

test('код планшета одноразовый', async () => {
  const m = await env.panel('manager');
  const { code } = (await m.post('/devices', { location: 'b1' })).body;
  assert.equal((await env.call('POST', '/staff-api/device', {}, { code: code.toLowerCase() })).status, 200);
  expectError(await env.call('POST', '/staff-api/device', {}, { code }), 'bad_code', 401);
});

test('управляющий меняет цену, часы, сезон и сотрудников', async () => {
  const m = await env.panel('manager'), g = await env.guest();
  const raf = (await m.get('/menu')).body.items.find((i: any) => i.id === 'latte');
  const edit = (variants: object[]) => m.put('/items/latte', { cat: raf.cat, kk: raf.kk, ru: raf.ru, stamp: raf.stamp, active: true, variants });
  assert.equal((await edit([{ size: '350', price: 990, decaf: null }])).status, 200);
  const r = await g.order();
  expectError(r, 'total_changed');
  assert.equal(r.body.total, 990);
  expectError(await edit([{ size: '350', price: 0, decaf: null }]), 'bad_request', 400);
  assert.equal((await edit(raf.variants)).status, 200);

  const { id } = (await m.post('/items', { cat: 'coffee', kk: 'Раф', ru: 'Раф', stamp: true, active: true, variants: [{ size: '350', price: 1300, decaf: null }] })).body;
  assert.equal((await g.order({ lines: [{ id, size: '350', decaf: false, n: 1 }], total: 1300 })).status, 200);

  await m.put('/season', { season: 'spring' });
  assert.equal((await g.get('/state')).body.menu.season, 'spring');
  expectError(await m.put('/locations/b1', { active: true, hours: ['вздор'] }), 'bad_hours', 400);
  assert.equal((await m.put('/locations/b3', { active: true, hours: Array(7).fill(['09:00', '21:00']) })).status, 200);

  const worker = await env.panel();
  await m.put('/staff/' + worker.id, { active: false });
  expectError(await worker.get('/board'), 'no_staff', 401);
  expectError(await m.put('/staff/' + m.id, { active: false }), 'self', 400);
});

test('удаление данных: имя, телефон и Telegram стираются, при активном заказе нельзя', async () => {
  const g = await env.guest(), { id } = (await g.order()).body;
  expectError(await g.del('/me'), 'has_active_orders');
  await barista.finish(id);
  assert.equal((await g.del('/me')).status, 200);
  const { rows } = await env.pool.query('select telegram_id, phone, first_name from customers where id = $1', [g.id]);
  assert.deepEqual(rows, [{ telegram_id: null, phone: null, first_name: '' }]);
  expectError(await g.get('/state'), 'unauthorized', 401);
  assert.equal((await env.pool.query('select count(*)::int as n from outbox where customer_id = $1', [g.id])).rows[0].n, 0);
});

test('сообщения: повтор после сбоя, блокировка бота не мешает заказу', async () => {
  await env.pool.query('delete from outbox');
  const g = await env.guest(), { id } = (await g.order()).body;
  await barista.move(id, 'accepted');
  const sent: Outgoing[] = [];
  const mine = () => sent.filter((m) => m.chat_id === g.telegramId);
  await flushOutbox(env.pool, async () => { throw new SendError('retry', 'network', 0); });
  await flushOutbox(env.pool, async (m) => { sent.push(m); });
  await flushOutbox(env.pool, async (m) => { sent.push(m); });
  assert.equal(mine().length, 1);
  assert.match(mine()[0]!.text, /принят/);
  await barista.move(id, 'in_progress');
  await barista.move(id, 'ready');
  await flushOutbox(env.pool, async () => { throw new SendError('blocked', 'bot was blocked by the user'); });
  await flushOutbox(env.pool, async (m) => { sent.push(m); });
  assert.equal(mine().length, 1);
  assert.equal((await barista.get('/board')).body.orders.find((o: any) => o.id === id).noBot, true);
  assert.equal((await barista.move(id, 'picked_up')).status, 200);
});

test('устаревшее «принят» не приходит после «готов»', async () => {
  await env.pool.query('delete from outbox');
  const g = await env.guest(), { id } = (await g.order()).body;
  for (const s of ['accepted', 'ready']) await barista.move(id, s);
  const sent: Outgoing[] = [];
  await flushOutbox(env.pool, async (m) => { sent.push(m); });
  assert.deepEqual(sent.map((m) => /готов/.test(m.text)), [true]);
});

test('сигналы управляющему приходят по одному разу', async () => {
  await env.pool.query('delete from outbox');
  await env.pool.query(`update locations set active = (id = 'b1'), offline_alerted = false`);
  const g = await env.guest(), { id } = (await g.order()).body;
  await env.pool.query(`update orders set created_at = now() - interval '4 minutes' where id = $1`, [id]);
  await raiseAlerts(env.pool, 777);
  await raiseAlerts(env.pool, 777);
  await env.pool.query(`update devices set last_seen_at = now() - interval '5 minutes'`);
  await raiseAlerts(env.pool, 777);
  await raiseAlerts(env.pool, 777);
  const { rows } = await env.pool.query(`select kind, count(*)::int as n from outbox where chat_id = 777 and (order_id is null or order_id = $1) group by kind order by kind`, [id]);
  assert.deepEqual(rows, [{ kind: 'alert_new', n: 1 }, { kind: 'alert_offline', n: 1 }]);
});

test('наружу отдаются только файлы приложения', async () => {
  for (const url of ['/server/package.json', '/js/../server/.env', '/js/%2e%2e/server/src/config.ts', '/.git/config', '/docs/telegram-plan.md', '/docker-compose.dev.yml']) {
    assert.equal((await env.app.inject({ url })).statusCode, 404, url);
  }
  assert.equal((await env.app.inject({ url: '/js/qara.js' })).statusCode, 200);
});

test('бот: приветствие с кнопкой, контакт, блокировка и ответы Telegram', async () => {
  const bot = createBot(env.pool, '1:test');
  bot.botInfo = { id: 1, is_bot: true, first_name: 'Qara', username: 'qara_bot' } as any;
  const calls: { method: string; payload: any }[] = [];
  let fail: object | null = null;
  bot.api.config.use(async (_prev, method, payload) => { calls.push({ method, payload }); return (fail ?? { ok: true, result: true }) as any; });
  const from = { id: 5001, is_bot: false, first_name: 'Дана', language_code: 'ru' }, chat = { id: 5001, type: 'private', first_name: 'Дана' };
  let n = 0;
  const send = (m: object) => bot.handleUpdate({ update_id: ++n, message: { message_id: n, date: 1, from, chat, ...m } } as any);

  await send({ text: '/start', entities: [{ type: 'bot_command', offset: 0, length: 6 }] });
  assert.match(calls[0]!.payload.text, /^Привет!/);
  assert.equal(calls[0]!.payload.reply_markup.inline_keyboard[0][0].web_app.url, 'https://qara.test/app');
  assert.equal(calls[1]!.method, 'setChatMenuButton');

  const phone = async () => (await env.pool.query('select phone, bot_blocked from customers where telegram_id = 5001')).rows[0];
  await send({ contact: { phone_number: '77010000000', first_name: 'Чужой', user_id: 7 } });
  assert.equal((await phone()).phone, null);
  await send({ contact: { phone_number: '77012223344', first_name: 'Дана', user_id: 5001 } });
  assert.equal((await phone()).phone, '+77012223344');

  const member = (status: string) => ({ user: bot.botInfo, status });
  await bot.handleUpdate({ update_id: ++n, my_chat_member: { chat, from, date: 1, old_chat_member: member('member'), new_chat_member: member('kicked') } } as any);
  assert.equal((await phone()).bot_blocked, true);

  const kind = async (error_code: number, parameters = {}) => {
    fail = { ok: false, error_code, description: 'x', parameters };
    return sender(bot)({ chat_id: 5001, text: 'т', button: null }).then(() => null, (e: SendError) => [e.kind, e.afterS]);
  };
  assert.deepEqual(await kind(403), ['blocked', undefined]);
  assert.deepEqual(await kind(429, { retry_after: 7 }), ['retry', 8]);
  assert.deepEqual(await kind(502), ['retry', undefined]);
  assert.deepEqual(await kind(400), ['fatal', undefined]);
});
