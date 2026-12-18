import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BOT_TOKEN, sign } from './helpers.ts';
import { endOfDay, minutesToClose, startOfDay, validHours } from '../src/hours.ts';
import { normalizePhone, verifyInitData } from '../src/telegram.ts';
import { hello } from '../src/texts.ts';
// @ts-ignore общий код приложения без типов
import { compute } from '../../js/qara.js';

const user = { id: 42, first_name: 'Айгүл & co' };

test('подпись Telegram: верная принимается, подделанная, чужая и просроченная нет', () => {
  const now = Date.now(), s = Math.floor(now / 1000);
  assert.equal(verifyInitData(sign(user), BOT_TOKEN, now)?.id, 42);
  assert.equal(verifyInitData(sign(user).replace('42', '43'), BOT_TOKEN, now), null);
  assert.equal(verifyInitData(sign(user, s, 'другой:токен'), BOT_TOKEN, now), null);
  assert.equal(verifyInitData(sign(user, s - 25 * 3600), BOT_TOKEN, now), null);
  assert.equal(verifyInitData(sign(user, s + 3600), BOT_TOKEN, now), null);
  assert.equal(verifyInitData('', BOT_TOKEN), null);
  assert.equal(verifyInitData(sign(user, s, ''), '', now), null);
  assert.equal(verifyInitData('hash=abc', BOT_TOKEN), null);
});

test('часы работы по Астане (UTC+5)', () => {
  const week = Array(7).fill(['08:00', '22:00']);
  // 18 декабря 2026, пятница
  assert.equal(minutesToClose(week, new Date('2026-12-18T02:59:00Z')), 0); // 07:59
  assert.equal(minutesToClose(week, new Date('2026-12-18T03:00:00Z')), 14 * 60); // 08:00
  assert.equal(minutesToClose(week, new Date('2026-12-18T16:50:00Z')), 10); // 21:50
  assert.equal(minutesToClose(week, new Date('2026-12-18T17:00:00Z')), 0); // 22:00
  const fridayOff = week.with(4, null);
  assert.equal(minutesToClose(fridayOff, new Date('2026-12-18T07:00:00Z')), 0);
  assert.ok(minutesToClose(fridayOff, new Date('2026-12-17T07:00:00Z')) > 0);
  const late = Array(7).fill(null).with(4, ['18:00', '02:00']); // только ночь с пятницы на субботу
  assert.equal(minutesToClose(late, new Date('2026-12-18T20:30:00Z')), 30); // суббота 01:30
  assert.equal(minutesToClose(late, new Date('2026-12-17T20:30:00Z')), 0); // пятница 01:30
  assert.equal(minutesToClose(late, new Date('2026-12-18T21:00:00Z')), 0); // суббота 02:00
});

test('границы суток считаются по Астане', () => {
  const at = new Date('2026-12-18T20:30:15Z'); // 19 декабря 01:30:15
  assert.equal(startOfDay(at).toISOString(), '2026-12-18T19:00:00.000Z');
  assert.equal(endOfDay(at).toISOString(), '2026-12-19T19:00:00.000Z');
});

test('проверка расписания и номера', () => {
  assert.ok(validHours(Array(7).fill(['08:00', '24:00'])));
  assert.ok(!validHours(Array(6).fill(null)));
  assert.ok(!validHours(Array(7).fill(['8:00', '22:00'])));
  assert.ok(!validHours(Array(7).fill(['08:00', '08:00'])));
  assert.equal(normalizePhone('+7 (701) 123-45-67'), '+77011234567');
  assert.equal(normalizePhone('123'), null);
});

test('приветствие бота совпадает с текстом в дизайне', () => {
  for (const season of ['spring', 'summer', 'autumn', 'winter']) for (const lang of ['kk', 'ru'] as const) {
    const v = compute({ platform: 'telegram', season, lang, screen: 'chat', stamps: 0, branch: 0, cart: [], item: 'latte', cat: 'coffee' }, () => {}, { timers: [] }, 844);
    assert.equal(hello(season, lang), v.t.botHello);
  }
});
