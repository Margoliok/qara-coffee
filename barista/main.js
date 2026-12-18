// Панель бариста: вход, доска заказов, стоп-лист, завершённые. Настройки управляющего в manager.js.
import { html, render, Component } from '../js/vendor/preact-htm.js';
import { call, clock, Dialog, errText, money, sizeName, sound } from './common.js';
import { MenuPage, SettingsPage } from './manager.js';
import { NewsPage } from './news.js';

const COLUMNS = [['Новые', ['new']], ['Готовим', ['accepted', 'in_progress']], ['Готовы', ['ready']]];
const REASONS = [['stock', 'Закончились продукты'], ['busy', 'Слишком много заказов'], ['closing', 'Закрываемся'], ['equipment', 'Не работает оборудование']];
const DONE = { picked_up: 'Выдан', rejected: 'Отказ', cancelled: 'Отменил гость', no_show: 'Не забрали' };
const PREP_MIN = 10;

// ───── Вход ─────
class Gate extends Component {
  constructor() { super(); this.state = { code: '', who: null, pin: '', error: '' }; }
  async run(fn) { try { await fn(); this.props.onDone(); } catch (e) { this.setState({ error: errText(e), pin: '' }); } }
  press(k) {
    if (k === '←') return this.setState((s) => ({ pin: s.pin.slice(0, -1) }));
    if (k !== 'Войти') return this.setState((s) => ({ pin: (s.pin + k).slice(0, 6), error: '' }));
    sound.unlock();
    this.run(() => call('POST', '/login', { staffId: this.state.who.id, pin: this.state.pin }));
  }
  render({ session }, s) {
    if (!session) {
      return html`<div class="gate"><div><h1>Qara Coffee</h1><p style="margin:0">Введите код планшета. Его создаёт управляющий в настройках.</p>
        <form style="display:contents" onSubmit=${(e) => { e.preventDefault(); this.run(() => call('POST', '/device', { code: s.code })); }}>
          <label class="field">Код планшета<input value=${s.code} autocomplete="off" autocapitalize="characters" maxlength="8" onInput=${(e) => this.setState({ code: e.target.value, error: '' })} /></label>
          ${s.error && html`<div class="error" role="alert">${s.error}</div>`}
          <button class="btn main" disabled=${s.code.trim().length !== 8}>Подключить</button>
        </form></div></div>`;
    }
    if (!s.who) {
      return html`<div class="gate"><div><h1>Кто на смене?</h1><div class="muted">${session.shop}</div>
        <div class="names">${session.names.map((n) => html`<button class="btn" key=${n.id} onClick=${() => this.setState({ who: n, pin: '', error: '' })}>${n.name}</button>`)}</div></div></div>`;
    }
    return html`<div class="gate"><div><h1>${s.who.name}</h1>
      <div class="dots" aria-label=${`Введено цифр: ${s.pin.length}`}>${[...s.pin].map(() => html`<i></i>`)}</div>
      ${s.error && html`<div class="error" role="alert">${s.error}</div>`}
      <div class="pad">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '←', '0', 'Войти'].map((k) => html`<button key=${k} class=${k === 'Войти' ? 'ok' : ''} aria-label=${k === '←' ? 'Стереть' : k} disabled=${k === 'Войти' && s.pin.length < 4} onClick=${() => this.press(k)}>${k}</button>`)}</div>
      <button class="btn" onClick=${() => this.setState({ who: null, error: '' })}>Другой сотрудник</button></div></div>`;
  }
}

const Lines = ({ o }) => html`<ul class="lines">${o.lines.map((l) => html`<li><b>${l.n} ×</b><div>${l.ru} <span>${[sizeName(l.size), l.decaf ? 'ДЕКАФ' : ''].filter(Boolean).join(', ')}</span>${l.addons.map((a) => html`<div class="extra" key=${a.id}>+ ${a.ru}</div>`)}</div></li>`)}</ul>`;

// ───── Карточка заказа ─────
function Card({ o, now, busy, act, ask }) {
  const age = Math.floor((now - new Date(o.createdAt)) / 60_000);
  const start = o.readyAt && new Date(new Date(o.readyAt) - PREP_MIN * 60_000);
  const late = o.status === 'new' ? age >= 2 : o.status !== 'ready' && (o.readyAt ? now > new Date(o.readyAt) : age >= 15);
  return html`<article class=${'card ' + o.status} aria-label=${'Заказ ' + o.number}>
    <div class="head"><span class="num">${o.number}</span><span class=${'when' + (late ? ' late' : '')}>${o.readyAt ? html`к ${clock(o.readyAt)}<br />начать в ${clock(start)}` : html`как можно скорее<br />${age < 1 ? 'только что' : age + ' мин назад'}`}</span></div>
    <${Lines} o=${o} />
    ${o.promo > 0 && html`<div class="gift">Вечерняя скидка: сделать скидку ${money(o.promo)} в Paloma</div>`}
    ${o.gift > 0 && html`<div class="gift">Подарок: сделать скидку ${money(o.gift)} в Paloma</div>`}
    ${o.noBot && html`<div class="warn">Гость не получает сообщения. Позовите по номеру.</div>`}
    <div class="sum"><span class="muted">${o.guest || 'Гость'}${o.phone ? ', ••' + o.phone.slice(-4) : ''}</span><strong>${money(o.total)}</strong></div>
    <div class="acts">
      ${o.status === 'new' && html`<button class="btn go wide" disabled=${busy} onClick=${() => act(o, 'accepted')}>Принять</button>`}
      ${o.status === 'accepted' && html`<button class="btn main wide" disabled=${busy} onClick=${() => act(o, 'in_progress')}>Начать готовить</button>`}
      ${o.status === 'in_progress' && html`<button class="btn main wide" disabled=${busy} onClick=${() => act(o, 'ready')}>Готов</button>`}
      ${o.status === 'ready' ? html`<button class="btn main wide" disabled=${busy} onClick=${() => ask('give', o)}>Выдать</button><button class="btn" disabled=${busy} onClick=${() => ask('lost', o)}>Не забрали</button>`
      : html`<button class="btn danger" disabled=${busy} onClick=${() => ask('reject', o)}>Отказать</button>`}
    </div>
  </article>`;
}

class Panel extends Component {
  constructor() {
    super();
    this.state = { session: undefined, tab: 'board', board: null, closed: null, dialog: null, busy: false, error: '', lost: false, q: '', sound: false };
  }
  componentDidMount() {
    this.fails = 0;
    this.load();
    this.tick = setInterval(() => this.ring(), 4000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { this.stayAwake(); if (this.state.session?.staff) this.poll(); } });
  }
  async load() {
    try {
      const session = await call('GET', '/session');
      this.setState({ session, lost: false, sound: sound.ready });
      if (session.staff) { this.stayAwake(); this.poll(); }
    } catch (e) {
      if (e.code === 'no_device') this.setState({ session: null, lost: false });
      else { this.setState({ lost: true }); setTimeout(() => this.load(), 3000); }
    }
  }
  async stayAwake() { try { this.lock = await navigator.wakeLock?.request('screen'); } catch { /* планшет не поддерживает или экономит заряд */ } }

  // ───── Опрос: он же сообщает серверу, что панель на связи ─────
  async poll() {
    clearTimeout(this.timer);
    const seq = (this.seq = (this.seq || 0) + 1);
    try {
      const board = await call('GET', '/board');
      if (seq !== this.seq) return;
      const known = new Set(this.state.board?.orders.map((o) => o.id));
      const fresh = board.orders.some((o) => o.status === 'new' && !known.has(o.id));
      this.fails = 0;
      this.skew = Date.now() - new Date(board.now);
      this.setState({ board, lost: false, sound: sound.ready });
      if (fresh) sound.play();
    } catch (e) {
      if (seq !== this.seq) return;
      if (['no_staff', 'no_device'].includes(e.code)) { this.setState({ board: null }); return this.load(); }
      if (++this.fails >= 2 && !this.state.lost) { this.setState({ lost: true }); sound.play('lost'); }
    }
    this.timer = setTimeout(() => this.poll(), 3000);
  }
  /** Сигнал повторяется, пока есть непринятый заказ или нет связи */
  ring() {
    const s = this.state;
    if (!s.session?.staff) return;
    if (s.lost) sound.play('lost');
    else if (s.board?.orders.some((o) => o.status === 'new')) sound.play();
  }

  async act(o, to, reason) {
    this.setState({ busy: true, error: '' });
    try { await call('POST', `/orders/${o.id}/status`, { to, ...(reason ? { reason } : {}) }); } catch (e) { this.setState({ error: `Заказ ${o.number}: ${errText(e)}` }); }
    this.setState({ busy: false, dialog: null });
    this.poll();
  }
  async pause(minutes) {
    try { await call('POST', '/pause', { minutes }); this.setState({ error: '' }); } catch (e) { this.setState({ error: errText(e) }); }
    this.setState({ dialog: null });
    this.poll();
  }
  async open(tab) {
    this.setState({ tab, error: '', q: '', closed: null });
    if (tab === 'closed') try { this.setState({ closed: await call('GET', '/closed') }); } catch (e) { this.setState({ error: errText(e) }); }
  }
  async logout() {
    if (this.state.board?.orders.length) return this.setState({ dialog: { kind: 'logout' } });
    this.leave();
  }
  async leave() {
    try { await call('POST', '/logout'); } catch (e) { return this.setState({ error: errText(e), dialog: null }); }
    clearTimeout(this.timer); this.seq++;
    this.lock?.release().catch(() => {});
    this.setState({ board: null, tab: 'board', dialog: null });
    this.load();
  }

  Window({ kind, o }) {
    const close = () => this.setState({ dialog: null }), busy = this.state.busy;
    if (kind === 'give') {
      return html`<${Dialog} label=${'Выдать заказ ' + o.number} onClose=${close}><h2>Заказ ${o.number}: пробейте в Paloma</h2><${Lines} o=${o} />
        ${o.promo > 0 && html`<div class="gift">Вечерняя скидка: ${money(o.promo)}</div>`}
        ${o.gift > 0 && html`<div class="gift">Скидка за подарок: ${money(o.gift)}</div>`}
        <div class="big">${money(o.total)}</div>
        <div class="acts"><button class="btn main wide" disabled=${busy} onClick=${() => this.act(o, 'picked_up')}>Оплачен, выдать</button><button class="btn" onClick=${close}>Назад</button></div></${Dialog}>`;
    }
    if (kind === 'lost') {
      return html`<${Dialog} label="Не забрали" onClose=${close}><h2>Гость не пришёл за заказом ${o.number}?</h2><p style="margin:0">Бонусы не начислятся. Вернуть заказ на доску нельзя.</p>
        <div class="acts"><button class="btn danger wide" disabled=${busy} onClick=${() => this.act(o, 'no_show')}>Да, не забрали</button><button class="btn" onClick=${close}>Назад</button></div></${Dialog}>`;
    }
    if (kind === 'reject') {
      return html`<${Dialog} label="Отказать" onClose=${close}><h2>Почему отказываем в заказе ${o.number}?</h2>${REASONS.map(([id, text]) => html`<button class="btn" key=${id} disabled=${busy} onClick=${() => this.act(o, 'rejected', id)}>${text}</button>`)}<button class="btn small" onClick=${close}>Назад</button></${Dialog}>`;
    }
    if (kind === 'logout') {
      return html`<${Dialog} label="Выход" onClose=${close}><h2>На доске есть заказы</h2><p style="margin:0">Пока никто не вошёл, новые заказы не принимаются, а сигнала не будет.</p>
        <div class="acts"><button class="btn danger wide" onClick=${() => this.leave()}>Всё равно выйти</button><button class="btn" onClick=${close}>Остаться</button></div></${Dialog}>`;
    }
    return html`<${Dialog} label="Пауза" onClose=${close}><h2>Остановить приём новых заказов</h2>${[[15, 'На 15 минут'], [30, 'На 30 минут'], [60, 'На час'], [-1, 'До конца дня']].map(([m, t]) => html`<button class="btn" key=${m} onClick=${() => this.pause(m)}>${t}</button>`)}<button class="btn small" onClick=${close}>Назад</button></${Dialog}>`;
  }

  render(_, s) {
    if (s.session === undefined) return html`<div class="gate"><div>${s.lost ? 'Нет связи с сервером, пробуем снова…' : 'Загрузка…'}</div></div>`;
    if (!s.session?.staff) return html`<${Gate} session=${s.session} onDone=${() => this.load()} />`;
    const b = s.board, manager = s.session.staff.role === 'manager', paused = b?.state === 'paused';
    const tabs = [['board', 'Заказы'], ['stop', 'Стоп-лист'], ['closed', 'Завершённые'], ...(manager ? [['menu', 'Меню и цены'], ['news', 'Новости'], ['settings', 'Настройки']] : [])];
    const q = s.q.replace(/\D/g, ''), match = (o) => !q || String(o.number).includes(q) || (q.length >= 3 && (o.phone || '').endsWith(q));
    const now = new Date(Date.now() - (this.skew || 0));
    const search = html`<input type="search" inputmode="numeric" placeholder="№ или цифры телефона" aria-label="Поиск по номеру заказа или последним цифрам телефона" value=${s.q} onInput=${(e) => this.setState({ q: e.target.value })} style="width:270px;color:#10301B" />`;
    return html`<div class="shell">
      <header class="top">
        <nav>${tabs.map(([id, t]) => html`<button key=${id} aria-current=${s.tab === id ? 'page' : 'false'} onClick=${() => this.open(id)}>${t}</button>`)}</nav>
        <div class="right">
          ${['board', 'closed'].includes(s.tab) && search}
          <button class="btn small" onClick=${() => { sound.unlock().then(() => { sound.play(); this.setState({ sound: true }); }); }}>Проверить звук</button>
          ${paused ? html`<button class="btn go small" onClick=${() => this.pause(0)}>Снять паузу</button>` : html`<button class="btn small" onClick=${() => this.setState({ dialog: { kind: 'pause' } })}>Пауза</button>`}
          <button class="btn small" onClick=${() => this.logout()}>${s.session.staff.name}: выйти</button>
        </div>
      </header>
      ${s.lost && html`<div class="bar red" role="alert">Нет связи. Новые заказы не приходят, приём остановится сам. Проверьте интернет.</div>`}
      ${!s.sound && html`<button class="bar yellow" onClick=${() => sound.unlock().then(() => { sound.play(); this.setState({ sound: true }); })}>Звук выключен. Нажмите, чтобы включить</button>`}
      ${paused && html`<div class="bar yellow">Приём на паузе до ${clock(b.pausedUntil)}</div>`}
      ${b?.state === 'closed' && html`<div class="bar yellow">По расписанию кофейня закрыта, новые заказы не приходят</div>`}
      ${b?.state === 'soon' && html`<div class="bar yellow">Кофейня не подключена к приложению. Включить её может управляющий в настройках.</div>`}
      ${s.error && html`<div class="bar red" role="alert">${s.error}</div>`}
      ${s.tab === 'board' && html`<main class="board">${COLUMNS.map(([title, st]) => { const list = (b?.orders || []).filter((o) => st.includes(o.status) && match(o)); return html`<section class="col" key=${title}><h2><span>${title}</span><span>${list.length || ''}</span></h2><div class="list">${list.map((o) => html`<${Card} key=${o.id} o=${o} now=${now} busy=${s.busy} act=${(x, to) => this.act(x, to)} ask=${(kind, x) => this.setState({ dialog: { kind, o: x } })} />`)}</div></section>`; })}</main>`}
      ${s.tab === 'stop' && html`<${StopPage} />`}
      ${s.tab === 'closed' && html`<main class="page"><h1 style="margin-bottom:12px">Завершённые сегодня</h1>${s.closed?.length === 0 && html`<p>Пока ничего нет.</p>`}
        <table class="table"><tbody>${(s.closed || []).filter(match).map((o) => html`<tr key=${o.id}><td><strong>${o.number}</strong></td><td>${clock(o.updatedAt)}</td><td>${DONE[o.status]}</td><td>${o.lines.map((l) => `${l.n} × ${[l.ru, ...l.addons.map((a) => a.ru.toLowerCase())].join(' + ')}`).join(', ')}</td><td>${o.phone ? '••' + o.phone.slice(-4) : ''}</td><td style="white-space:nowrap">${money(o.total)}</td></tr>`)}</tbody></table></main>`}
      ${s.tab === 'menu' && html`<${MenuPage} />`}
      ${s.tab === 'news' && html`<${NewsPage} />`}
      ${s.tab === 'settings' && html`<${SettingsPage} />`}
      ${s.dialog && this.Window(s.dialog)}
    </div>`;
  }
}

// ───── Стоп-лист ─────
class StopPage extends Component {
  constructor() { super(); this.state = { menu: null, error: '' }; }
  componentDidMount() { this.load(); }
  async load() { try { this.setState({ menu: await call('GET', '/menu'), error: '' }); } catch (e) { this.setState({ error: errText(e) }); } }
  async flip(i, addon) { try { await (addon ? call('POST', '/addon-stop', { addon: i.id, on: !i.stop }) : call('POST', '/stop', { item: i.id, on: !i.stop })); await this.load(); } catch (e) { this.setState({ error: errText(e) }); } }
  render(_, { menu, error }) {
    const group = (title, list, addon) => list.length > 0 && html`<h3>${title}</h3><div class="rows">${list.map((i) => html`<div key=${i.id} class=${'row' + (i.stop ? ' off' : '')}><span class="name">${i.ru}</span><button class=${'btn small' + (i.stop ? ' main' : '')} onClick=${() => this.flip(i, addon)}>${i.stop ? 'Вернуть' : 'Закончилось'}</button></div>`)}</div>`;
    return html`<main class="page"><h1>Стоп-лист</h1><p class="muted">Отметьте, что закончилось. Гости сразу перестанут это заказывать. Отметка держится, пока её не снимут.</p>
      ${error && html`<div class="error" role="alert">${error}</div>`}
      ${menu && group('Добавки', menu.addons.filter((a) => a.active), true)}
      ${menu?.categories.map((c) => group(c.ru, menu.items.filter((i) => i.cat === c.id && i.active)))}</main>`;
  }
}

render(html`<${Panel} />`, document.getElementById('root'));
