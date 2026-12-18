import { createHmac, timingSafeEqual } from 'node:crypto';

export interface TgUser { id: number; first_name?: string; language_code?: string }

/**
 * Проверка подписи данных запуска Mini App:
 * https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
 */
export function verifyInitData(initData: string, botToken: string, now = Date.now(), maxAgeS = 24 * 3600): TgUser | null {
  if (!botToken || !initData) return null;
  const params = new URLSearchParams(initData);
  const hash = params.get('hash') ?? '';
  if (!/^[0-9a-f]{64}$/.test(hash)) return null;
  params.delete('hash');
  const text = [...params].map(([k, v]) => `${k}=${v}`).sort().join('\n');
  const secret = createHmac('sha256', 'WebAppData').update(botToken).digest();
  const expected = createHmac('sha256', secret).update(text).digest();
  if (!timingSafeEqual(expected, Buffer.from(hash, 'hex'))) return null;
  const age = now / 1000 - Number(params.get('auth_date'));
  if (!(age > -300 && age < maxAgeS)) return null;
  try {
    const user = JSON.parse(params.get('user') ?? '');
    return Number.isSafeInteger(user?.id) ? user : null;
  } catch { return null; }
}

export function normalizePhone(raw: string): string | null {
  const d = raw.replace(/\D/g, '');
  return d.length >= 10 && d.length <= 15 ? '+' + d : null;
}
