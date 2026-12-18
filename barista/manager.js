// Разделы управляющего: меню и цены, часы работы, сезон, сотрудники, планшеты.
import { html, Component } from '../js/vendor/preact-htm.js';
import { call, clock, Dialog, errText, money, sizeName } from './common.js';

const DAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const SEASONS = [['winter', 'Зима'], ['spring', 'Весна'], ['summer', 'Лето'], ['autumn', 'Осень']];
const STATES = { open: 'принимает заказы', soon: 'не подключена', closed: 'закрыта по расписанию', paused: 'на паузе', offline: 'панель не на связи' };

export class MenuPage extends Component {
  constructor() { super(); this.state = { menu: null, edit: null, error: '' }; }
  componentDidMount() { this.load(); }
  async load() { try { this.setState({ menu: await call('GET', '/menu') }); } catch (e) { this.setState({ error: errText(e) }); } }
  async save(e) {
    e.preventDefault();
    const { id, ...x } = this.state.edit;
    const body = { cat: x.cat, kk: x.kk, ru: x.ru, stamp: x.stamp, active: x.active, variants: x.variants.map((v) => ({ size: v.size.trim(), price: Number(v.price), decaf: v.decaf === '' || v.decaf == null ? null : Number(v.decaf) })) };
    try { await (id ? call('PUT', '/items/' + id, body) : call('POST', '/items', body)); this.setState({ edit: null, error: '' }); await this.load(); } catch (err) { this.setState({ error: errText(err) }); }
  }
  patch(p) { this.setState((s) => ({ edit: { ...s.edit, ...p }, error: '' })); }
  variant(i, p) { this.patch({ variants: this.state.edit.variants.map((v, j) => (j === i ? { ...v, ...p } : v)) }); }
  Editor(x) {
    const close = () => this.setState({ edit: null, error: '' });
    return html`<${Dialog} label="Позиция меню" onClose=${close}><form style="display:contents" onSubmit=${(e) => this.save(e)}>
      <h2>${x.id ? x.ru : 'Новая позиция'}</h2>
      <label class="field">Название по-русски<input required maxlength="80" value=${x.ru} onInput=${(e) => this.patch({ ru: e.target.value })} /></label>
      <label class="field">Название по-казахски<input required maxlength="80" value=${x.kk} onInput=${(e) => this.patch({ kk: e.target.value })} /></label>
      <label class="field">Раздел<select value=${x.cat} onChange=${(e) => this.patch({ cat: e.target.value })}>${this.state.menu.categories.map((c) => html`<option key=${c.id} value=${c.id}>${c.ru}</option>`)}</select></label>
      ${x.variants.map((v, i) => html`<div class="variants" key=${i}>
        <label class="field">Объём<input placeholder="без размера" value=${v.size} pattern="s|[0-9]{2,4}" title="Число миллилитров, s для чайника или пусто" onInput=${(e) => this.variant(i, { size: e.target.value })} /></label>
        <label class="field">Цена, ₸<input required type="number" min="1" max="1000000" value=${v.price} onInput=${(e) => this.variant(i, { price: e.target.value })} /></label>
        <label class="field">Декаф, ₸<input type="number" min="1" max="1000000" placeholder="нет" value=${v.decaf ?? ''} onInput=${(e) => this.variant(i, { decaf: e.target.value })} /></label>
        <button type="button" class="btn small danger" style="padding:0" aria-label="Убрать размер" disabled=${x.variants.length < 2} onClick=${() => this.patch({ variants: x.variants.filter((_, j) => j !== i) })}>×</button></div>`)}
      ${x.variants.length < 6 && html`<button type="button" class="btn small" onClick=${() => this.patch({ variants: [...x.variants, { size: '', price: '', decaf: '' }] })}>Добавить размер</button>`}
      <label class="check"><input type="checkbox" checked=${x.stamp} onChange=${(e) => this.patch({ stamp: e.target.checked })} />Участвует в программе «седьмой кофе в подарок»</label>
      <label class="check"><input type="checkbox" checked=${x.active} onChange=${(e) => this.patch({ active: e.target.checked })} />Показывать гостям</label>
      ${!x.id && html`<div class="muted">Фото и цвет возьмём у раздела.</div>`}
      ${this.state.error && html`<div class="error" role="alert">${this.state.error}</div>`}
      <div class="acts"><button class="btn main wide">Сохранить</button><button type="button" class="btn" onClick=${close}>Назад</button></div>
    </form></${Dialog}>`;
  }
  render(_, { menu, edit, error }) {
    return html`<main class="page"><div class="line" style="align-items:center;justify-content:space-between"><h1>Меню и цены</h1><button class="btn main" disabled=${!menu} onClick=${() => this.setState({ error: '', edit: { cat: menu.categories[0].id, kk: '', ru: '', stamp: false, active: true, variants: [{ size: '', price: '', decaf: '' }] } })}>Новая позиция</button></div>
      <p class="muted">Меню общее для всех кофеен. Те же цены должны стоять в Paloma.</p>
      ${!edit && error && html`<div class="error" role="alert">${error}</div>`}
      ${menu?.categories.map((c) => html`<h3>${c.ru}</h3><div class="rows">${menu.items.filter((i) => i.cat === c.id).map((i) => html`<div key=${i.id} class=${'row' + (i.active ? '' : ' hidden')}><span class="name">${i.ru}<div class="muted">${i.active ? '' : 'скрыто, '}${i.variants.map((v) => `${sizeName(v.size)} ${money(v.price)}`.trim()).join(', ')}</div></span><button class="btn small" onClick=${() => this.setState({ error: '', edit: structuredClone(i) })}>Изменить</button></div>`)}</div>`)}
      ${edit && this.Editor(edit)}</main>`;
  }
}

export class SettingsPage extends Component {
  constructor() { super(); this.state = { data: null, error: '', note: '', person: { name: '', role: 'barista', pin: '' }, pinFor: null, code: null }; }
  componentDidMount() { this.load(); }
  async load() { try { this.setState({ data: await call('GET', '/settings') }); } catch (e) { this.setState({ error: errText(e) }); } }
  async run(fn, note = 'Сохранено') { try { await fn(); this.setState({ error: '', note }); await this.load(); return true; } catch (e) { this.setState({ error: errText(e), note: '' }); return false; } }
  shop(id, p) { this.setState((s) => ({ note: '', data: { ...s.data, locations: s.data.locations.map((l) => (l.id === id ? { ...l, ...p, dirty: true } : l)) } })); }

  Shop(l) {
    const day = (i, v) => this.shop(l.id, { hours: l.hours.map((h, j) => (j === i ? v : h)) });
    return html`<div class="card" key=${l.id}><h3>${l.ru}</h3><div class="muted">Сейчас ${STATES[l.state]}</div>
      <label class="check"><input type="checkbox" checked=${l.active} onChange=${(e) => this.shop(l.id, { active: e.target.checked })} />Подключена к приложению</label>
      <div class="hours">${DAYS.map((d, i) => { const h = l.hours[i]; return html`<strong>${d}</strong><input type="checkbox" aria-label=${d + ': рабочий день'} checked=${!!h} onChange=${(e) => day(i, e.target.checked ? ['08:00', '22:00'] : null)} />${h ? html`<input type="time" aria-label=${d + ': открытие'} value=${h[0]} onInput=${(e) => day(i, [e.target.value, h[1]])} /><input type="time" aria-label=${d + ': закрытие'} value=${h[1] === '24:00' ? '00:00' : h[1]} onInput=${(e) => day(i, [h[0], e.target.value])} />` : html`<span style="grid-column:span 2">выходной</span>`}`; })}</div>
      <button class="btn main" disabled=${!l.dirty} onClick=${() => this.run(() => call('PUT', '/locations/' + l.id, { active: l.active, hours: l.hours }))}>Сохранить</button></div>`;
  }
  render(_, s) {
    const d = s.data, p = s.person, setP = (x) => this.setState({ person: { ...p, ...x } });
    if (!d) return html`<main class="page">${s.error || 'Загрузка…'}</main>`;
    return html`<main class="page">
      <div aria-live="polite" style="min-height:26px">${s.error ? html`<span class="error">${s.error}</span>` : s.note}</div>
      <section class="section"><h2>Сезон оформления</h2><div class="line">${SEASONS.map(([id, t]) => html`<button key=${id} class=${'btn' + (d.season === id ? ' main' : '')} aria-pressed=${String(d.season === id)} onClick=${() => this.run(() => call('PUT', '/season', { season: id }))}>${t}</button>`)}</div><div class="muted">Меняется картинка в приложении. Накопленные бонусы гостей остаются.</div></section>
      <section class="section"><h2>Кофейни и часы работы</h2><div class="muted">Время Астаны. Если закрытие раньше открытия, смена идёт за полночь.</div><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(390px,1fr));gap:12px">${d.locations.map((l) => this.Shop(l))}</div></section>
      <section class="section"><h2>Сотрудники</h2><div class="rows">${d.staff.map((x) => html`<div class=${'row' + (x.active ? '' : ' hidden')} key=${x.id} style="flex-wrap:wrap"><span class="name">${x.name}<div class="muted">${x.role === 'manager' ? 'управляющий' : 'бариста'}${x.active ? '' : ', отключён'}</div></span>
          <button class="btn small" onClick=${() => this.setState({ pinFor: { ...x, pin: '' } })}>Новый PIN</button>
          <button class="btn small" onClick=${() => this.run(() => call('PUT', '/staff/' + x.id, { active: !x.active }))}>${x.active ? 'Отключить' : 'Вернуть'}</button></div>`)}</div>
        <form class="line" onSubmit=${async (e) => { e.preventDefault(); if (await this.run(() => call('POST', '/staff', p), 'Сотрудник добавлен')) this.setState({ person: { name: '', role: 'barista', pin: '' } }); }}>
          <label class="field" style="width:240px">Имя<input required maxlength="80" value=${p.name} onInput=${(e) => setP({ name: e.target.value })} /></label>
          <label class="field" style="width:180px">Роль<select value=${p.role} onChange=${(e) => setP({ role: e.target.value })}><option value="barista">Бариста</option><option value="manager">Управляющий</option></select></label>
          <label class="field" style="width:150px">PIN, 4–6 цифр<input required type="password" autocomplete="new-password" inputmode="numeric" pattern="[0-9]{4,6}" value=${p.pin} onInput=${(e) => setP({ pin: e.target.value })} /></label>
          <button class="btn main">Добавить</button></form></section>
      <section class="section"><h2>Планшеты</h2><div class="rows">${d.devices.map((x) => html`<div class="row" key=${x.id}><span class="name">${x.shop}<div class="muted">${x.lastSeen ? 'на связи в ' + clock(x.lastSeen) : 'ещё не подключался'}</div></span><button class="btn small danger" onClick=${() => this.run(() => call('DELETE', '/devices/' + x.id), 'Планшет отключён')}>Отключить</button></div>`)}</div>
        <div class="line">${d.locations.map((l) => html`<button class="btn small" key=${l.id} onClick=${() => this.run(async () => { const r = await call('POST', '/devices', { location: l.id }); this.setState({ code: { ...r, shop: l.ru } }); }, '')}>Код для ${l.ru}</button>`)}</div></section>
      ${s.code && html`<${Dialog} label="Код планшета" onClose=${() => this.setState({ code: null })}><h2>${s.code.shop}</h2><div class="big">${s.code.code}</div><p style="margin:0">Введите этот код на новом планшете по адресу ${location.origin}/staff. Код действует 30 минут и срабатывает один раз.</p><button class="btn main" onClick=${() => this.setState({ code: null })}>Готово</button></${Dialog}>`}
      ${s.pinFor && html`<${Dialog} label="Новый PIN" onClose=${() => this.setState({ pinFor: null })}><form style="display:contents" onSubmit=${async (e) => { e.preventDefault(); if (await this.run(() => call('PUT', '/staff/' + s.pinFor.id, { pin: s.pinFor.pin }), 'PIN изменён')) this.setState({ pinFor: null }); }}><h2>${s.pinFor.name}</h2><label class="field">Новый PIN, 4–6 цифр<input required type="password" autocomplete="new-password" inputmode="numeric" pattern="[0-9]{4,6}" value=${s.pinFor.pin} onInput=${(e) => this.setState({ pinFor: { ...s.pinFor, pin: e.target.value } })} /></label>${s.error && html`<div class="error">${s.error}</div>`}<button class="btn main">Сохранить</button></form></${Dialog}>`}
    </main>`;
  }
}
