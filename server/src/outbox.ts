import type pg from 'pg';
import { config } from './config.ts';
import { type Db, one, rows } from './db.ts';
import { minutesToClose } from './hours.ts';
import { locations, panelOnline } from './menu.ts';
import { bot as botTexts, type Lang, orderMessage } from './texts.ts';

export interface Outgoing { chat_id: number; text: string; button: string | null }

/** Отправитель бросает SendError, чтобы очередь знала, повторять ли */
export class SendError extends Error {
  kind: 'retry' | 'blocked' | 'fatal'; afterS: number | undefined;
  constructor(kind: 'retry' | 'blocked' | 'fatal', message: string, afterS?: number) {
    super(message);
    this.kind = kind; this.afterS = afterS;
  }
}

export async function enqueueOrderMessage(db: Db, orderId: string, status: string) {
  const o = (await one(db, `select o.number, o.total, o.reason, o.customer_id, c.telegram_id, c.lang, l.kk, l.ru
    from orders o join customers c on c.id = o.customer_id join locations l on l.id = o.location_id where o.id = $1`, [orderId]))!;
  const lang: Lang = o.lang, text = orderMessage(status, { ...o, place: { kk: o.kk, ru: o.ru } }, lang);
  if (!text || !o.telegram_id) return;
  await db.query('insert into outbox (chat_id, customer_id, order_id, kind, text, button) values ($1,$2,$3,$4,$5,$6) on conflict do nothing',
    [o.telegram_id, o.customer_id, orderId, status, text, botTexts[lang].open]);
}

const BACKOFF_S = [5, 15, 30, 60, 120, 300, 600];

/** Один проход очереди. Сообщение сначала бронируется, поэтому сеть не держит транзакцию. */
export async function flushOutbox(pool: pg.Pool, send: (m: Outgoing) => Promise<void>) {
  await pool.query(`update outbox set failed_at = now(), error = 'expired' where sent_at is null and failed_at is null and expires_at < now()`);
  // «Принят» уже не нужен, если заказ ушёл дальше
  await pool.query(`update outbox b set failed_at = now(), error = 'outdated' from orders o
    where o.id = b.order_id and b.kind = 'accepted' and b.sent_at is null and b.failed_at is null and o.status not in ('accepted', 'in_progress')`);
  const due = await rows(pool, `update outbox set attempts = attempts + 1, next_at = now() + interval '1 minute'
    where id in (select id from outbox where sent_at is null and failed_at is null and next_at <= now() order by id limit 20 for update skip locked) returning *`);
  for (const m of due.sort((a, b) => a.id - b.id)) {
    try {
      await send(m);
      await pool.query('update outbox set sent_at = now(), error = null where id = $1', [m.id]);
    } catch (e) {
      const err = e instanceof SendError ? e : new SendError('retry', String(e));
      if (err.kind === 'blocked' && m.customer_id) await pool.query('update customers set bot_blocked = true where id = $1', [m.customer_id]);
      if (err.kind === 'retry') {
        const wait = err.afterS ?? BACKOFF_S[Math.min(m.attempts, BACKOFF_S.length) - 1]!;
        await pool.query('update outbox set next_at = now() + make_interval(secs => $2), error = $3 where id = $1', [m.id, wait, err.message]);
      } else {
        await pool.query('update outbox set failed_at = now(), error = $2 where id = $1', [m.id, err.message]);
      }
    }
  }
  return due.length;
}

/** Сигналы управляющему: заказ не приняли за 3 минуты, панель пропала в рабочее время */
export async function raiseAlerts(pool: pg.Pool, chatId = config.alertChatId, now = new Date()) {
  if (!chatId) return;
  await pool.query(`insert into outbox (chat_id, order_id, kind, text)
    select $1, o.id, 'alert_new', 'Заказ № ' || o.number || ' не принят больше 3 минут. ' || l.ru
    from orders o join locations l on l.id = o.location_id
    where o.status = 'new' and o.created_at < now() - interval '3 minutes' on conflict do nothing`, [chatId]);
  for (const l of await locations(pool)) {
    const lost = l.active && minutesToClose(l.hours, now) > 0 && !panelOnline(l, now);
    if (lost === l.offline_alerted) continue;
    await pool.query('update locations set offline_alerted = $2 where id = $1', [l.id, lost]);
    if (lost) await pool.query(`insert into outbox (chat_id, kind, text) values ($1, 'alert_offline', $2)`, [chatId, `Панель бариста не на связи, приём заказов остановлен. ${l.ru}`]);
  }
}
