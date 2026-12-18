import { Bot, type Context, GrammyError, InlineKeyboard } from 'grammy';
import type pg from 'pg';
import { upsertTelegramCustomer } from './auth.ts';
import { config } from './config.ts';
import { season } from './menu.ts';
import { type Outgoing, SendError } from './outbox.ts';
import { normalizePhone } from './telegram.ts';
import { bot as T, hello } from './texts.ts';

const openButton = (text: string) => (config.appUrl ? new InlineKeyboard().webApp(text, config.appUrl) : undefined);
const withButton = (text: string) => { const kb = openButton(text); return kb ? { reply_markup: kb } : {}; };

export interface ContactMessage { fromId: number; contactUserId: number | undefined; phone: string }

/** Номер принимаем, только если человек прислал собственный контакт */
export async function saveContact(pool: pg.Pool, m: ContactMessage): Promise<boolean> {
  const phone = normalizePhone(m.phone);
  if (!phone || m.contactUserId !== m.fromId) return false;
  await pool.query('update customers set phone = $2, bot_blocked = false where telegram_id = $1', [m.fromId, phone]);
  return true;
}

export function createBot(pool: pg.Pool, token: string) {
  const bot = new Bot(token);
  const customer = (ctx: Context) => upsertTelegramCustomer(pool, ctx.from!);
  const dm = bot.chatType('private');

  dm.command('start', async (ctx) => {
    const c = await customer(ctx);
    await pool.query('update customers set bot_blocked = false where id = $1', [c.id]);
    await ctx.reply(hello(await season(pool), c.lang), withButton(T[c.lang].open));
    if (config.appUrl) await ctx.setChatMenuButton({ menu_button: { type: 'web_app', text: T[c.lang].menu, web_app: { url: config.appUrl } } });
  });
  dm.on('message:contact', async (ctx) => {
    const c = await customer(ctx), contact = ctx.message.contact;
    const ok = await saveContact(pool, { fromId: ctx.from.id, contactUserId: contact.user_id, phone: contact.phone_number });
    await ctx.reply(ok ? T[c.lang].phoneSaved : T[c.lang].foreignContact, withButton(T[c.lang].open));
  });
  dm.on('message', async (ctx) => { const c = await customer(ctx); await ctx.reply(T[c.lang].other, withButton(T[c.lang].open)); });
  bot.on('my_chat_member', async (ctx) => {
    if (ctx.chat.type !== 'private') return;
    await pool.query('update customers set bot_blocked = $2 where telegram_id = $1', [ctx.chat.id, ctx.myChatMember.new_chat_member.status === 'kicked']);
  });
  return bot;
}

/** Отправка одного сообщения из очереди */
export const sender = (bot: Bot) => async (m: Outgoing) => {
  try {
    await bot.api.sendMessage(m.chat_id, m.text, m.button ? withButton(m.button) : {});
  } catch (e) {
    if (!(e instanceof GrammyError)) throw new SendError('retry', 'network');
    if (e.error_code === 403) throw new SendError('blocked', e.description);
    if (e.error_code === 429) throw new SendError('retry', e.description, (e.parameters.retry_after ?? 5) + 1);
    throw new SendError(e.error_code >= 500 ? 'retry' : 'fatal', e.description);
  }
};
