// Часы работы по времени Астаны. Во всём Казахстане с марта 2024 единый UTC+5.
const OFFSET_MIN = 5 * 60, DAY = 1440;

export type DayHours = [string, string] | null;

const toMin = (s: string) => { const [h, m] = s.split(':').map(Number); return h! * 60 + m!; };

function astana(at: Date) {
  const min = Math.floor(at.getTime() / 60_000) + OFFSET_MIN;
  const day = Math.floor(min / DAY);
  return { minute: min - day * DAY, weekday: (((day + 3) % 7) + 7) % 7 }; // 1 января 1970: четверг; неделя с понедельника
}

/** Сколько минут осталось до закрытия; 0, если закрыто. Понимает смены за полночь. */
export function minutesToClose(hours: DayHours[], at: Date): number {
  const { minute, weekday } = astana(at);
  const span = ([from, to]: [string, string]) => { const a = toMin(from), b = toMin(to); return [a, b > a ? b : b + DAY] as const; };
  const today = hours[weekday], prev = hours[(weekday + 6) % 7];
  if (today) { const [a, b] = span(today); if (minute >= a && minute < b) return b - minute; }
  if (prev) { const b = span(prev)[1]; if (minute + DAY < b) return b - minute - DAY; }
  return 0;
}

export function todayHours(hours: DayHours[], at: Date): string {
  const h = hours[astana(at).weekday];
  return h ? `${h[0]}–${h[1]}` : '';
}

/** Ближайшая полночь в Астане */
export const endOfDay = (at: Date) => new Date((Math.floor(at.getTime() / 60_000) + DAY - astana(at).minute) * 60_000);
/** Начало текущих суток в Астане */
export const startOfDay = (at: Date) => new Date(endOfDay(at).getTime() - DAY * 60_000);

export const validHours = (v: unknown): v is DayHours[] => Array.isArray(v) && v.length === 7
  && v.every((d) => d === null || (Array.isArray(d) && d.length === 2 && d.every((x) => /^([01]\d|2[0-3]):[0-5]\d$|^24:00$/.test(x)) && d[0] !== d[1] && d[0] !== '24:00'));
