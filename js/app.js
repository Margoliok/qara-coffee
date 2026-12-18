// Оболочка демо: панель управления для показа заказчику + телефон с прототипом.
import { html, render, Component } from './vendor/preact-htm.js';
import { compute, SEASONS, PLATFORMS, SCREENS } from './qara.js';
import { DEMO } from './demo-data.js';
import { PhoneApp } from './views.js';

const MOBILE_MAX = 560;

const SEASON_UI = {
  spring: { ru: 'Весна', kk: 'Көктем', dot: '#F3B8C4' },
  summer: { ru: 'Лето', kk: 'Жаз', dot: '#A9BE63' },
  autumn: { ru: 'Осень', kk: 'Күз', dot: '#E2892B' },
  winter: { ru: 'Зима', kk: 'Қыс', dot: '#A9D0DC' }
};
const PLATFORM_UI = { ios: 'iPhone', android: 'Android', telegram: 'Telegram' };
const LOYALTY_UI = { spring: 'Урюк', summer: 'Цветник', autumn: 'Сад', winter: 'Небо' };
const SCREEN_UI = { onboard: 'Вход', chat: 'Чат-бот', home: 'Главная', menu: 'Меню', product: 'Товар', cart: 'Корзина', status: 'Статус заказа', garden: 'Лояльность', places: 'Кофейни', news: 'Новости' };

function readUrl() {
  const q = new URLSearchParams(location.search);
  const pick = (k, list) => (list.includes(q.get(k)) ? q.get(k) : undefined);
  const out = {};
  const p = pick('platform', PLATFORMS); if (p) out.platform = p;
  const s = pick('season', SEASONS); if (s) out.season = s;
  const l = pick('lang', ['kk', 'ru']); if (l) out.lang = l;
  const sc = pick('screen', SCREENS); if (sc) out.screen = sc;
  return out;
}

const base = () => ({
  platform: 'ios', season: 'summer', lang: 'kk', screen: 'onboard',
  stamps: 4, branch: 0, cat: 'coffee', item: 'latte', size: undefined, decaf: false, addons: [], qty: 1, evening: false,
  cart: [], when: 0, payBy: 0, step: 1, meow: false, phone: '', msgs: [], draft: '', orderNo: 214
});

const isMobile = () => window.innerWidth <= MOBILE_MAX;

class App extends Component {
  constructor() {
    super();
    const init = { ...base(), ...readUrl() };
    if (init.platform === 'telegram' && init.screen === 'onboard') init.screen = 'chat';
    this.state = { ...init, vw: window.innerWidth, vh: window.innerHeight, sheet: false, copied: false };
    this.api = { timers: [] };
    this.set = (patch) => this.setState(patch);
    this.onResize = () => this.setState({ vw: window.innerWidth, vh: window.innerHeight });
  }
  componentDidMount() {
    this.syncUrl();
    window.addEventListener('resize', this.onResize);
    window.addEventListener('orientationchange', this.onResize);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', this.onResize);
  }
  syncUrl() {
    const s = this.state;
    const q = new URLSearchParams({ platform: s.platform, season: s.season, lang: s.lang, screen: s.screen });
    history.replaceState(null, '', location.pathname + '?' + q.toString());
  }
  componentDidUpdate(_, prev) {
    const s = this.state;
    if (['platform', 'season', 'lang', 'screen'].some((k) => prev[k] !== s[k])) this.syncUrl();
  }
  componentWillUnmount() { this.api.timers.forEach(clearTimeout); }

  setPlatform(p) {
    const s = this.state;
    let screen = s.screen;
    if (p === 'telegram' && screen === 'onboard') screen = 'chat';
    if (p !== 'telegram' && screen === 'chat') screen = 'onboard';
    this.setState({ platform: p, screen });
  }
  goScreen(sc) {
    const patch = { screen: sc };
    if (sc === 'status' && this.state.step === undefined) patch.step = 1;
    this.setState(patch);
  }
  reset() {
    this.api.timers.forEach(clearTimeout);
    this.api.timers = [];
    const s = this.state;
    this.setState({ ...base(), platform: s.platform, season: s.season, lang: s.lang, screen: s.platform === 'telegram' ? 'chat' : 'onboard', sheet: false });
  }
  copyLink() {
    const url = location.href;
    const done = () => { this.setState({ copied: true }); setTimeout(() => this.setState({ copied: false }), 1800); };
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, done); else done();
  }

  Controls() {
    const s = this.state;
    const seg = (list, cur, label, onPick) => html`<div class="seg" role="group" aria-label=${label} style=${`grid-template-columns:repeat(${list.length},minmax(0,1fr))`}>${list.map(([id, text, dot]) => html`<button type="button" key=${id} aria-pressed=${String(cur === id)} onClick=${() => onPick(id)}>${dot && html`<i style=${`background:${dot}`}></i>`}${text}</button>`)}</div>`;
    const screens = SCREENS.filter((x) => (s.platform === 'telegram' ? true : x !== 'chat'));
    return html`<div class="controls">
      <section>
        <h3>Платформа</h3>
        ${seg(PLATFORMS.map((p) => [p, PLATFORM_UI[p]]), s.platform, 'Платформа', (p) => this.setPlatform(p))}
      </section>
      <section>
        <h3>Сезон оформления</h3>
        ${seg(SEASONS.map((x) => [x, SEASON_UI[x].ru, SEASON_UI[x].dot]), s.season, 'Сезон', (x) => this.setState({ season: x }))}
      </section>
      <section>
        <h3>Время суток</h3>
        ${seg([[false, 'День'], [true, 'После ' + DEMO.evening.from]], s.evening, 'Время суток', (x) => this.setState({ evening: x }))}
        <p class="hint">Вечером круассаны, десерты и сытная еда дешевле на ${DEMO.evening.percent}%.</p>
      </section>
      <section>
        <h3>Язык приложения</h3>
        ${seg([['kk', 'Қазақша'], ['ru', 'Русский']], s.lang, 'Язык', (x) => this.setState({ lang: x }))}
      </section>
      <section>
        <h3>Экраны</h3>
        <div class="screens">${screens.map((x) => html`<button type="button" key=${x} aria-current=${s.screen === x ? 'true' : 'false'} onClick=${() => { this.goScreen(x); if (isMobile()) this.setState({ sheet: false }); }}>${x === 'garden' ? LOYALTY_UI[s.season] : SCREEN_UI[x]}</button>`)}</div>
      </section>
      <section>
        <h3><label for="stamps">Программа лояльности: ${Math.min(6, s.stamps)} из 6</label></h3>
        <input id="stamps" type="range" min="0" max="6" step="1" value=${Math.min(6, s.stamps)} onInput=${(e) => this.setState({ stamps: Number(e.target.value) })} />
        <p class="hint">Каждый кофе добавляет один элемент. Шесть собраны — седьмой кофе в подарок, скидка появится в корзине.</p>
      </section>
      <section>
        <h3><label for="branch">Кофейня</label></h3>
        <select id="branch" value=${String(s.branch)} onChange=${(e) => this.setState({ branch: Number(e.target.value) })}>
          ${DEMO.branches.map((b, i) => html`<option key=${b.id} value=${String(i)}>${b.ru}${b.cat ? ' (живёт кот)' : ''}</option>`)}
        </select>
      </section>
      <div class="actions">
        <button type="button" class="ghost" onClick=${() => this.reset()}>Сбросить демо</button>
        <button type="button" class="ghost" onClick=${() => this.copyLink()}>${s.copied ? 'Ссылка скопирована' : 'Скопировать ссылку'}</button>
      </div>
    </div>`;
  }

  render(_, s) {
    const mobile = s.vw <= MOBILE_MAX;
    const W = s.platform === 'android' ? 412 : 390;
    const designH = s.platform === 'android' ? 892 : 844;
    let scale, H;
    if (mobile) {
      scale = s.vw / W;
      H = Math.round(s.vh / scale);
    } else {
      H = designH;
      const availH = s.vh - 76, availW = s.vw - 420;
      scale = Math.min(1, availH / (H + 28), Math.max(0.5, availW / (W + 28)));
    }
    const v = compute(s, this.set, this.api, H, { ...DEMO, promo: { ...DEMO.evening, now: s.evening } });
    const phone = html`<${PhoneApp} v=${v} st=${s} set=${this.set} />`;

    if (mobile) {
      return html`<div class="m-stage" style=${`height:${s.vh}px`}>
        <div class="m-scale" style=${`width:${W}px;height:${H}px;transform:scale(${scale})`}>${phone}</div>
        <button type="button" class="demo-tab" aria-expanded=${String(s.sheet)} aria-controls="sheet" onClick=${() => this.setState({ sheet: !s.sheet })}>Демо</button>
        ${s.sheet && html`<div class="scrim" onClick=${() => this.setState({ sheet: false })}></div>`}
        <div id="sheet" class=${'sheet' + (s.sheet ? ' open' : '')} role="dialog" aria-modal="true" aria-label="Настройки демо" aria-hidden=${String(!s.sheet)}>
          <div class="sheet-head"><strong>Qara Coffee · демо</strong><button type="button" class="close" aria-label="Закрыть" onClick=${() => this.setState({ sheet: false })}>×</button></div>
          ${this.Controls()}
        </div>
      </div>`;
    }

    const fw = (W + 28) * scale, fh = (H + 28) * scale;
    return html`<div class="d-layout">
      <aside class="panel">
        <header>
          <div class="brand"><span>QARA</span> COFFEE</div>
          <h1>Прототип мобильного приложения</h1>
          <p>Интерактивный макет: пройдите путь гостя от входа до готового заказа и подарочного кофе. Всё кликается.</p>
        </header>
        ${this.Controls()}
        <footer>Откройте эту ссылку на телефоне: макет займёт весь экран, а настройки будут под кнопкой «Демо».</footer>
      </aside>
      <main class="stage" aria-label="Прототип приложения">
        <div style=${`width:${fw}px;height:${fh}px`}>
          <div class=${'device ' + s.platform} style=${`width:${W + 28}px;height:${H + 28}px;transform:scale(${scale})`}>
            <div class="screen">${phone}</div>
          </div>
        </div>
        <p class="caption">${PLATFORM_UI[s.platform]} · ${SEASON_UI[s.season].ru} · ${s.lang === 'kk' ? 'Қазақша' : 'Русский'}</p>
      </main>
    </div>`;
  }
}

render(html`<${App} />`, document.getElementById('root'));
