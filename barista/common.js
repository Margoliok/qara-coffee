import { html } from '../js/vendor/preact-htm.js';

export class ApiError extends Error { constructor(code, data = {}) { super(code); this.code = code; this.data = data; } }

export async function call(method, path, body) {
  let res;
  try {
    res = await fetch('/staff-api' + path, { method, signal: AbortSignal.timeout(8000), headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  } catch { throw new ApiError('network'); }
  const data = await res.json().catch(() => null);
  if (data === null || res.status >= 500) throw new ApiError('network');
  if (!res.ok) throw new ApiError(data.error || 'server', data);
  return data;
}

const ERR = {
  network: 'Нет связи с сервером. Попробуйте ещё раз.', bad_code: 'Код неверный или устарел.', bad_pin: 'Неверный PIN.', pin_locked: 'Слишком много ошибок. Вход закрыт на 5 минут.',
  bad_status: 'Статус заказа уже изменился.', same_sizes: 'Размеры не должны повторяться.', bad_hours: 'Проверьте часы работы.', bad_dates: 'Дата окончания раньше даты начала.', not_found: 'Этого уже нет. Обновите страницу.', self: 'Нельзя отключить самого себя или этот планшет.', bad_request: 'Проверьте введённые данные.', too_fast: 'Слишком часто. Подождите минуту.'
};
export const errText = (e) => ERR[e.code] || 'Что-то пошло не так.';
export const money = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ' ') + ' ₸';
export const clock = (iso) => new Date(iso).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Almaty' });
export const sizeName = (s) => (s === 's' ? 'чайник' : s ? s + ' мл' : '');

export const Dialog = ({ label, onClose, children }) => html`<div class="scrim" onClick=${(e) => { if (e.target === e.currentTarget) onClose(); }} onKeyDown=${(e) => { if (e.key === 'Escape') onClose(); }}>
  <div class="dialog" role="dialog" aria-modal="true" aria-label=${label} tabindex="-1" ref=${(el) => { if (el && !el.contains(document.activeElement)) el.focus(); }}>${children}</div></div>`;

// ───── Звук: синтезируется, поэтому не зависит от загрузки файлов ─────
let ctx;
export const sound = {
  /** Браузер разрешает звук только после нажатия */
  unlock() { ctx ??= new AudioContext(); return ctx.resume(); },
  get ready() { return ctx?.state === 'running'; },
  play(kind = 'order') {
    if (!this.ready) return;
    const notes = kind === 'order' ? [[880, 0], [1175, .18], [1568, .36]] : [[330, 0], [262, .35]];
    for (const [f, at] of notes) {
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
      o.type = 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.9, t + .02); g.gain.exponentialRampToValueAtTime(0.0001, t + .45);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + .5);
    }
  }
};
