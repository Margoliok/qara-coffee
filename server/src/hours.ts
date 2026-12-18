// Часы работы по времени Астаны. Во всём Казахстане с марта 2024 единый UTC+5.
const OFFSET_MIN = 5 * 60, DAY = 1440;

export type DayHours = [string, string] | null;

const toMin = (s: string) => { const [h, m] = s.split(':').map(Number); return h! * 60 + m!; };

function astana(at: Date) {
  const min = Math.floor(at.getTime() / 60_000) + OFFSET_MIN;
  const day = Math.floor(min / DAY);
  return { minute: min - day * DAY, weekday: (((day + 3) % 7) + 7) % 7 }; // 1 января 1970: четверг; неделя с понедельника
}

/** Текущая смена в минутах от полуночи дня, когда она началась. Понимает смены за полночь. */
function shift(hours: DayHours[], at: Date) {
  const { minute, weekday } = astana(at);
  const span = ([from, to]: [string, string]) => { const open = toMin(from), b = toMin(to); return { open, close: b > open ? b : b + DAY }; };
  const today = hours[weekday], prev = hours[(weekday + 6) % 7];
  if (today) { const s = span(today); if (minute >= s.open && minute < s.close) return { ...s, now: minute }; }
  if (prev) { const s = span(prev); if (minute + DAY < s.close) return { ...s, now: minute + DAY }; }
  return null;
}

/** Сколько минут осталось до закрытия; 0, если закрыто */
export function minutesToClose(hours: DayHours[], at: Date): number {
  const s = shift(hours, at);
  return s ? s.close - s.now : 0;
}

/** Наступило ли в текущей смене время from. После полуночи вечер продолжается до закрытия. */
export function isEvening(hours: DayHours[], from: string, at: Date): boolean {
  const s = shift(hours, at), start = toMin(from);
  return !!s && s.now >= (start < s.open ? start + DAY : start);
}

export const TIME = '^([01]\\d|2[0-3]):[0-5]\\d$';

export function todayHours(hours: DayHours[], at: Date): string {
  const h = hours[astana(at).weekday];
  return h ? `${h[0]}–${h[1]}` : '';
}

/** Сегодняшняя дата в Астане: 2026-12-31 */
export const today = (at: Date) => new Date(at.getTime() + OFFSET_MIN * 60_000).toISOString().slice(0, 10);
/** Ближайшая полночь в Астане */
export const endOfDay = (at: Date) => new Date((Math.floor(at.getTime() / 60_000) + DAY - astana(at).minute) * 60_000);
/** Начало текущих суток в Астане */
export const startOfDay = (at: Date) => new Date(endOfDay(at).getTime() - DAY * 60_000);

export const validHours = (v: unknown): v is DayHours[] => Array.isArray(v) && v.length === 7
  && v.every((d) => d === null || (Array.isArray(d) && d.length === 2 && d.every((x) => /^([01]\d|2[0-3]):[0-5]\d$|^24:00$/.test(x)) && d[0] !== d[1] && d[0] !== '24:00'));
