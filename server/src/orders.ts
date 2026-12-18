import type pg from 'pg';
import { addonsOf, unitPrice } from '../../js/price.js';
import type { Customer } from './auth.ts';
import { GIFT_AT, MAX_ACTIVE_ORDERS, MAX_ITEMS, PREP_MINUTES } from './config.ts';
import { type Db, one, rows, tx } from './db.ts';
import { AppError } from './errors.ts';
import { addons, items, location, promo, shopState } from './menu.ts';
import { enqueueOrderMessage } from './outbox.ts';

export type Status = 'new' | 'accepted' | 'in_progress' | 'ready' | 'picked_up' | 'rejected' | 'cancelled' | 'no_show';
export const ACTIVE: Status[] = ['new', 'accepted', 'in_progress', 'ready'];

const STAFF_MOVES: Record<string, Status[]> = {
  new: ['accepted', 'rejected'],
  accepted: ['in_progress', 'ready', 'rejected'],
  in_progress: ['ready', 'rejected'],
  ready: ['picked_up', 'no_show']
};
const GUEST_MOVES: Record<string, Status[]> = { new: ['cancelled'], accepted: ['cancelled'] };

export interface NewOrder {
  key: string; branch: string; inMinutes: number; total: number; useGift: boolean;
  lines: { id: string; size: string; decaf: boolean; n: number; addons?: string[] }[];
}

export const stampBalance = async (db: Db, customerId: number): Promise<number> =>
  (await one(db, 'select coalesce(sum(delta), 0)::int as n from stamp_ledger where customer_id = $1', [customerId]))!.n;

const VIEW = `select o.id, o.number, o.status, o.location_id as branch, o.subtotal, o.gift_discount as gift, o.promo_discount as promo, o.total, o.ready_at as "readyAt", o.reason,
  o.created_at as "createdAt", o.updated_at as "updatedAt",
  (select json_agg(json_build_object('id', l.item_id, 'kk', l.kk, 'ru', l.ru, 'size', l.size, 'decaf', l.decaf, 'n', l.qty, 'price', l.price, 'discount', l.discount, 'addons', l.addons) order by l.pos) from order_lines l where l.order_id = o.id) as lines`;

export const orderView = (db: Db, id: string) => one(db, `${VIEW} from orders o where o.id = $1`, [id]);
/** Активные заказы и те, что завершились за последние 15 минут: гость должен увидеть итог */
export const currentOrders = (db: Db, customerId: number) => rows(db,
  `${VIEW} from orders o where o.customer_id = $1 and (o.status = any($2) or o.updated_at > now() - interval '15 minutes') order by o.created_at desc`, [customerId, ACTIVE]);
export const orderHistory = (db: Db, customerId: number) => rows(db,
  `${VIEW} from orders o where o.customer_id = $1 order by o.created_at desc limit 30`, [customerId]);

const STAFF_VIEW = `${VIEW}, c.first_name as guest, c.phone, c.bot_blocked as "noBot"`;
export const board = (db: Db, locationId: string) => rows(db,
  `${STAFF_VIEW} from orders o join customers c on c.id = o.customer_id where o.location_id = $1 and o.status = any($2) order by coalesce(o.ready_at, o.created_at)`, [locationId, ACTIVE]);
export const closedOrders = (db: Db, locationId: string, since: Date) => rows(db,
  `${STAFF_VIEW} from orders o join customers c on c.id = o.customer_id where o.location_id = $1 and not (o.status = any($2)) and o.updated_at >= $3 order by o.updated_at desc limit 200`, [locationId, ACTIVE, since]);

/** «Как обычно»: состав последнего полученного заказа */
export async function usualLines(db: Db, customerId: number) {
  const o = await one(db, `select id from orders where customer_id = $1 and status = 'picked_up' order by updated_at desc limit 1`, [customerId]);
  return o ? rows(db, `select item_id as id, size, decaf, qty as n, jsonb_path_query_array(addons, '$[*].id') as addons from order_lines where order_id = $1 order by pos`, [o.id]) : [];
}

export async function createOrder(pool: pg.Pool, customerId: number, input: NewOrder, now = new Date()) {
  return tx(pool, async (c) => {
    // Блокировка гостя выстраивает его заказы в очередь: подарок нельзя потратить дважды
    const me = (await one<Customer>(c, 'select * from customers where id = $1 for update', [customerId]))!;
    const dup = await one(c, 'select id from orders where customer_id = $1 and request_key = $2', [customerId, input.key]);
    if (dup) return (await orderView(c, dup.id))!;

    if (!me.consent_at) throw new AppError('consent_required');
    if (!me.phone) throw new AppError('phone_required');
    const active = (await one(c, 'select count(*)::int as n from orders where customer_id = $1 and status = any($2)', [customerId, ACTIVE]))!.n;
    if (active >= MAX_ACTIVE_ORDERS) throw new AppError('too_many_active', 409, { max: MAX_ACTIVE_ORDERS });

    const shop = await location(c, input.branch);
    if (!shop) throw new AppError('unknown_branch', 400);
    const asap = shopState(shop, now, PREP_MINUTES);
    if (asap !== 'open') throw new AppError(asap);
    if (shopState(shop, now, Math.max(PREP_MINUTES, input.inMinutes)) !== 'open') throw new AppError('closing_soon');

    if (input.lines.reduce((a, l) => a + l.n, 0) > MAX_ITEMS) throw new AppError('too_big', 409, { max: MAX_ITEMS });
    const menu = new Map((await items(c, shop.id)).map((i) => [i.id, i])), extras = await addons(c, shop.id), off = await promo(c, shop.hours, now);
    const lines = input.lines.map((l) => {
      const item = menu.get(l.id), v = item?.variants.find((x) => x.size === l.size), ids = addonsOf(l);
      if (!item || !v || (l.decaf && v.decaf == null) || ids.some((id) => !item.addons.includes(id))) throw new AppError('menu_changed');
      const picked = extras.filter((a) => ids.includes(a.id));
      if (picked.filter((a) => a.grp === 'milk').length > 1) throw new AppError('bad_request', 400);
      return { ...l, item, picked, u: unitPrice(item, l, extras, off)! };
    });
    const stopped = [...new Set(lines.flatMap((l) => [...(l.item.stop ? [l.id] : []), ...l.picked.filter((a) => a.stop).map((a) => a.id)]))];
    if (stopped.length) throw new AppError('stopped', 409, { items: stopped });

    const subtotal = lines.reduce((a, l) => a + l.u.full * l.n, 0), discount = lines.reduce((a, l) => a + l.u.off * l.n, 0);
    const coffees = lines.filter((l) => l.item.stamp);
    const gift = input.useGift && coffees.length > 0 && (await stampBalance(c, customerId)) >= GIFT_AT ? Math.min(...coffees.map((l) => l.u.base - l.u.off)) : 0; // добавки гость оплачивает
    const total = subtotal - discount - gift;
    if (total !== input.total) throw new AppError('total_changed', 409, { total });

    const { order_seq } = (await one(c, 'update locations set order_seq = order_seq + 1 where id = $1 returning order_seq', [shop.id]))!;
    const { id } = (await one(c, `insert into orders (number, customer_id, location_id, subtotal, gift_discount, promo_discount, total, ready_at, request_key, created_at, updated_at)
      values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$10) returning id`,
    [100 + (order_seq % 900), customerId, shop.id, subtotal, gift, discount, total, input.inMinutes ? new Date(now.getTime() + input.inMinutes * 60_000) : null, input.key, now]))!;
    for (const [i, l] of lines.entries()) {
      await c.query('insert into order_lines (order_id, pos, item_id, kk, ru, size, decaf, qty, price, stamp, discount, addons) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)',
        [id, i, l.id, l.item.kk, l.item.ru, l.size, l.decaf, l.n, l.u.full, l.item.stamp, l.u.off, JSON.stringify(l.picked.map(({ id, kk, ru, price }) => ({ id, kk, ru, price })))]);
    }
    await c.query(`insert into order_events (order_id, to_status) values ($1, 'new')`, [id]);
    if (gift) await c.query(`insert into stamp_ledger (customer_id, order_id, kind, delta) values ($1, $2, 'gift', $3)`, [customerId, id, -GIFT_AT]);
    await c.query('update customers set location_id = $2 where id = $1', [customerId, shop.id]);
    return (await orderView(c, id))!;
  });
}

export type Actor = { customer: number } | { staff: number; location: string };

export async function moveOrder(pool: pg.Pool, orderId: string, to: Status, actor: Actor, reason: string | null = null) {
  return tx(pool, async (c) => {
    const o = await one(c, 'select * from orders where id = $1 for update', [orderId]);
    const byGuest = 'customer' in actor;
    if (!o || (byGuest ? o.customer_id !== actor.customer : o.location_id !== actor.location)) throw new AppError('not_found', 404);
    if (o.status === to) return (await orderView(c, orderId))!; // повторное нажатие
    if (!(byGuest ? GUEST_MOVES : STAFF_MOVES)[o.status]?.includes(to)) throw new AppError('bad_status', 409, { status: o.status });

    await c.query('update orders set status = $2, reason = $3, updated_at = now() where id = $1', [orderId, to, reason]);
    await c.query('insert into order_events (order_id, from_status, to_status, staff_id) values ($1,$2,$3,$4)', [orderId, o.status, to, byGuest ? null : actor.staff]);

    if (to === 'picked_up') {
      // Один бонус за каждый оплаченный кофе: подаренная чашка не считается
      const cups = (await one(c, 'select coalesce(sum(qty), 0)::int as n from order_lines where order_id = $1 and stamp', [orderId]))!.n - (o.gift_discount > 0 ? 1 : 0);
      if (cups > 0) await c.query(`insert into stamp_ledger (customer_id, order_id, kind, delta) values ($1, $2, 'earn', $3)`, [o.customer_id, orderId, cups]);
    } else if (['rejected', 'cancelled', 'no_show'].includes(to) && o.gift_discount > 0) {
      await c.query(`insert into stamp_ledger (customer_id, order_id, kind, delta) values ($1, $2, 'gift_return', $3)`, [o.customer_id, orderId, GIFT_AT]);
    }
    await enqueueOrderMessage(c, orderId, to);
    return (await orderView(c, orderId))!;
  });
}
