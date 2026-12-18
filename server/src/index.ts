import { buildApp } from './app.ts';
import { createBot, sender } from './bot.ts';
import { config } from './config.ts';
import { createPool, migrate } from './db.ts';
import { seed } from './menu.ts';
import { flushOutbox, raiseAlerts } from './outbox.ts';

if (config.production) {
  for (const k of ['BOT_TOKEN', 'APP_URL', 'DATABASE_URL']) if (!process.env[k]) throw new Error(`Не задана переменная ${k}`);
}

const pool = createPool();
const app = await buildApp(pool);
pool.on('error', (err) => app.log.error({ err }, 'database connection lost'));
await migrate(pool);
await seed(pool);
await app.listen({ port: config.port, host: config.host });

let stopping = false;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Фоновая задача: ошибка одного прохода не останавливает следующие */
async function every(ms: number, name: string, job: () => Promise<unknown>) {
  while (!stopping) {
    try { await job(); } catch (err) { app.log.error({ err, name }, 'background job failed'); }
    await sleep(ms);
  }
}

void every(3600_000, 'sessions', () => pool.query('delete from sessions where expires_at < now()'));

const bot = config.botToken ? createBot(pool, config.botToken) : null;
if (bot) {
  bot.catch((e) => app.log.error({ err: e.error }, 'bot update failed'));
  // Опрос вместо вебхука; если Telegram недоступен, пробуем снова, сайт и панель продолжают работать
  void every(10_000, 'bot', () => bot.start({ allowed_updates: ['message', 'my_chat_member'], onStart: () => app.log.info('bot started') }));
  void every(1000, 'outbox', () => flushOutbox(pool, sender(bot)));
  void every(30_000, 'alerts', async () => {
    if (!bot.isInited() && process.uptime() > 30) app.log.warn('Telegram не отвечает: сообщения ждут в очереди, заказы работают');
    await raiseAlerts(pool);
  });
} else {
  app.log.warn('BOT_TOKEN не задан: бот выключен, гости не получают сообщений');
}

for (const sig of ['SIGINT', 'SIGTERM'] as const) {
  process.once(sig, async () => {
    stopping = true;
    await bot?.stop().catch(() => {});
    await app.close();
    await pool.end();
    process.exit(0);
  });
}
