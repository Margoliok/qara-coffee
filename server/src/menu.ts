import { createHash } from 'node:crypto';
import type pg from 'pg';
import { DEMO } from '../../js/demo-data.js';
import { PANEL_TIMEOUT_S } from './config.ts';
import { type Db, one, rows, tx } from './db.ts';
import { type DayHours, minutesToClose, todayHours } from './hours.ts';

export const SEASONS = ['spring', 'summer', 'autumn', 'winter'];

/** Начальное наполнение из данных макета. Ничего не делает, если меню уже есть. */
export async function seed(pool: pg.Pool) {
  await tx(pool, async (c) => {
    await c.query('select pg_advisory_xact_lock(7012027)');
    if (await one(c, 'select 1 from categories limit 1')) return;
    const hours = JSON.stringify(Array(7).fill(['08:00', '22:00'])); // тестовые, меняются в панели
    for (const [i, b] of DEMO.branches.entries()) {
      await c.query('insert into locations (id, kk, ru, short_kk, short_ru, has_cat, active, hours, sort) values ($1,$2,$3,$4,$5,$6,$7,$8,$9)',
        [b.id, b.kk, b.ru, b.shortKk, b.shortRu, b.cat, i === 0, hours, i]);
    }
    for (const [i, x] of DEMO.categories.entries()) {
      await c.query('insert into categories (id, kk, ru, img, color, sort) values ($1,$2,$3,$4,$5,$6)', [x.id, x.kk, x.ru, x.img, x.color, i]);
    }
    for (const [i, x] of DEMO.items.entries()) {
      await c.query('insert into items (id, category_id, kk, ru, img, color, stamp, sort) values ($1,$2,$3,$4,$5,$6,$7,$8)', [x.id, x.cat, x.kk, x.ru, x.img, x.color, x.stamp, i]);
      for (const [j, v] of x.variants.entries()) {
        await c.query('insert into variants (item_id, size, price, decaf_price, sort) values ($1,$2,$3,$4,$5)', [x.id, v.size, v.price, v.decaf, j]);
      }
    }
    await c.query(`insert into settings (key, value) values ('season', '"winter"')`);
  });
}

export interface Location {
  id: string; kk: string; ru: string; short_kk: string; short_ru: string; has_cat: boolean; active: boolean;
  hours: DayHours[]; paused_until: Date | null; seen_at: Date | null; offline_alerted: boolean;
}
export type ShopState = 'open' | 'soon' | 'closed' | 'paused' | 'offline';

const LOCATION_SQL = `select l.*, (select max(d.last_seen_at) from devices d where d.location_id = l.id and not d.revoked) as seen_at from locations l`;
export const locations = (db: Db) => rows<Location>(db, LOCATION_SQL + ' order by l.sort');
export const location = (db: Db, id: string) => one<Location>(db, LOCATION_SQL + ' where l.id = $1', [id]);

export const panelOnline = (l: Location, now: Date) => !!l.seen_at && now.getTime() - l.seen_at.getTime() < PANEL_TIMEOUT_S * 1000;

/** Принимает ли кофейня заказы, а если нет, то почему. prep: сколько минут нужно до закрытия. */
export function shopState(l: Location, now: Date, prep = 0): ShopState {
  if (!l.active) return 'soon';
  if (minutesToClose(l.hours, now) <= prep) return 'closed';
  if (l.paused_until && l.paused_until > now) return 'paused';
  return panelOnline(l, now) ? 'open' : 'offline';
}

export async function branches(db: Db, now: Date, prep: number) {
  return (await locations(db)).map((l) => ({
    id: l.id, kk: l.kk, ru: l.ru, shortKk: l.short_kk, shortRu: l.short_ru, cat: l.has_cat,
    state: shopState(l, now, prep), hours: todayHours(l.hours, now)
  }));
}

export interface Variant { size: string; price: number; decaf: number | null }
export interface Item {
  id: string; cat: string; kk: string; ru: string; img: string; color: string;
  stamp: boolean; active: boolean; stop: boolean; variants: Variant[];
}

export const items = (db: Db, locationId: string, withHidden = false) => rows<Item>(db, `
  select i.id, i.category_id as cat, i.kk, i.ru, i.img, i.color, i.stamp, i.active,
    exists (select 1 from stop_list s where s.item_id = i.id and s.location_id = $1) as stop,
    (select json_agg(json_build_object('size', v.size, 'price', v.price, 'decaf', v.decaf_price) order by v.sort) from variants v where v.item_id = i.id) as variants
  from items i join categories c on c.id = i.category_id
  where (i.active or $2) and exists (select 1 from variants v where v.item_id = i.id)
  order by c.sort, i.sort, i.id`, [locationId, withHidden]);

export const categories = (db: Db) => rows(db, 'select id, kk, ru, img, color from categories order by sort');
export const season = async (db: Db): Promise<string> => (await one(db, `select value from settings where key = 'season'`))?.value ?? 'winter';

/** Меню для гостя и его отпечаток: приложение не скачивает меню заново, пока оно не изменилось */
export async function menu(db: Db, locationId: string) {
  const data = { season: await season(db), categories: await categories(db), items: await items(db, locationId) };
  return { ...data, rev: createHash('sha256').update(locationId + JSON.stringify(data)).digest('hex').slice(0, 16) };
}
