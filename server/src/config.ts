const env = process.env;
const production = env.NODE_ENV === 'production';

export const config = {
  production,
  port: Number(env.PORT || 3100),
  host: env.HOST || '127.0.0.1',
  databaseUrl: env.DATABASE_URL || 'postgres://qara:qara@127.0.0.1:54329/qara',
  botToken: env.BOT_TOKEN || '',
  /** Публичный HTTPS-адрес приложения, например https://qara.example/app */
  appUrl: env.APP_URL || '',
  /** Чат управляющего для сигналов: панель не на связи, заказ никто не принял */
  alertChatId: env.ALERT_CHAT_ID ? Number(env.ALERT_CHAT_ID) : null,
  privacyUrl: env.PRIVACY_URL || '',
  trustProxy: env.TRUST_PROXY === '1',
  /** Вход гостя без Telegram. Только для разработки, в production не включается. */
  devLogin: !production && env.DEV_LOGIN === '1'
};

export const CONSENT_VERSION = '2026-12';
export const GIFT_AT = 6;
export const MAX_ACTIVE_ORDERS = 2;
export const MAX_ITEMS = 20;
export const PREP_MINUTES = 10;
export const PANEL_TIMEOUT_S = 90;
