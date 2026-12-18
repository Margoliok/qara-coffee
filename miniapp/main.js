// Рабочее приложение гостя в Telegram. Экраны и оформление общие с демо (js/), данные и заказы с сервера.
import { html, render, Component } from '../js/vendor/preact-htm.js';
import { compute } from '../js/qara.js';
import { PhoneApp } from '../js/views.js';
import { ApiError, call } from './api.js';
import { tg } from './telegram.js';
import { HomeExtra, Onboard, Orders, StatusCard, texts } from './views.js';

const ACTIVE = ['new', 'accepted', 'in_progress', 'ready'];
const STEP = { new: -1, accepted: 0, in_progress: 1, ready: 2, picked_up: 2 };
const WIDTH = 390, MAX_WIDTH = 480;
const VIEWS = { onboard: Onboard, orders: Orders };

// Корзина и «уже видел вход» переживают закрытие приложения. Хранилище может быть запрещено.
const store = {
  get(k, or) { try { return JSON.parse(localStorage.getItem('qara.' + k)) ?? or; } catch { return or; } },
  set(k, v) { try { localStorage.setItem('qara.' + k, JSON.stringify(v)); } catch { /* без сохранения */ } }
};
const savedCart = () => { const c = store.get('cart', []); return Array.isArray(c) ? c.filter((l) => l && typeof l.id === 'string' && l.n > 0) : []; };

/** Сумма корзины по ценам меню; позиции, которых больше нет, не считаются */
const cartSum = (cart, menu) => cart.reduce((a, l) => { const v = menu.items.find((i) => i.id === l.id)?.variants.find((x) => x.size === l.size); return a + (v ? (l.decaf && v.decaf != null ? v.decaf : v.price) * l.n : 0); }, 0);

class App extends Component {
  constructor() {
    super();
    this.state = {
      phase: 'loading', data: null, offline: false,
      platform: 'telegram', season: 'winter', lang: 'kk', screen: 'home', stamps: 0, branch: 0,
      cat: 'coffee', item: 'latte', size: undefined, decaf: false, qty: 1, cart: savedCart(), when: 0, useGift: true, meow: false,
      order: null, history: null, agree: false, busy: false, notice: '', asking: false, wiping: false, vw: innerWidth, vh: innerHeight
    };
    this.data = null; // последний ответ сервера; state обновляется с задержкой, поэтому логика читает отсюда
    this.set = (patch) => this.setState(patch.screen ? { notice: '', asking: false, wiping: false, ...patch } : patch);
    this.api = { timers: [], placeOrder: (o) => this.placeOrder(o), pickBranch: (i) => this.pickBranch(i), setLang: (l) => this.setLang(l) };
    this.onResize = () => this.setState({ vw: innerWidth, vh: innerHeight });
    this.onVisible = () => { if (!document.hidden && this.data) this.refresh(); };
    this.back = () => this.set({ screen: { product: 'menu', cart: 'menu' }[this.state.screen] || 'home' });
  }

  componentDidMount() {
    tg.start(this.onResize);
    tg.onBack(this.back);
    addEventListener('resize', this.onResize);
    document.addEventListener('visibilitychange', this.onVisible);
    this.boot();
  }
  componentDidUpdate(_, prev) {
    const s = this.state;
    if (s.cart !== prev.cart) { store.set('cart', s.cart); if (s.notice) this.setState({ notice: '' }); }
    if (s.phase === 'ready') tg.showBack(['product', 'cart', 'status', 'orders', 'onboard'].includes(s.screen));
    document.documentElement.lang = s.lang;
  }

  // ───── Данные с сервера ─────
  async boot() {
    this.setState({ phase: 'loading' });
    try {
      const d = await call('GET', '/state');
      const live = d.orders.find((o) => ACTIVE.includes(o.status));
      this.apply(d);
      this.setState({ phase: 'ready', lang: d.me.lang, order: live ?? null, screen: live ? 'status' : d.me.phone || store.get('seen', false) ? 'home' : 'onboard' });
      this.plan();
    } catch (e) {
      if (!(e instanceof ApiError)) console.error(e);
      this.setState({ phase: e.code === 'bad_signature' ? 'outside' : 'offline' });
    }
  }
  apply(d) {
    const old = this.data;
    const data = this.data = { ...d, menu: d.menu ?? old.menu };
    for (const o of d.orders) {
      const was = old?.orders.find((p) => p.id === o.id);
      if (was && was.status !== o.status) tg.buzz(o.status === 'rejected' ? 'error' : 'success');
    }
    this.setState((s) => ({
      // Цена сменилась, пока корзина открыта: предупреждаем, а не меняем сумму молча
      ...(old && d.menu && s.screen === 'cart' && cartSum(s.cart, old.menu) !== cartSum(s.cart, d.menu) ? { notice: texts(s.lang).err.total_changed } : {}),
      data, offline: false, season: data.menu.season, stamps: d.stamps, branch: d.branches.findIndex((b) => b.id === d.branch),
      order: s.order && (d.orders.find((o) => o.id === s.order.id) ?? s.order)
    }));
  }
  async refresh() {
    const seq = (this.seq = (this.seq || 0) + 1);
    try {
      const d = await call('GET', `/state?rev=${this.data.rev}`);
      if (seq === this.seq) { this.fails = 0; this.apply(d); } // опоздавший ответ не затирает свежий
    } catch (e) {
      if (!(e instanceof ApiError)) console.error(e);
      if ((this.fails = (this.fails || 0) + 1) >= 2) this.setState({ offline: true });
    }
  }
  /** Пока заказ в работе, спрашиваем часто, иначе редко. Свёрнутое приложение молчит. */
  plan() {
    clearTimeout(this.timer);
    const busy = this.data.orders.some((o) => ACTIVE.includes(o.status)) || this.fails > 0;
    this.timer = setTimeout(async () => { if (!document.hidden) await this.refresh(); this.plan(); }, busy ? 4000 : 20_000);
  }
  fail(e) {
    if (!(e instanceof ApiError)) console.error(e);
    const err = texts(this.state.lang).err;
    this.setState({ busy: false, notice: err[e.code] ?? err.other });
  }

  // ───── Действия ─────
  setLang(lang) { this.set({ lang }); call('POST', '/me', { lang }).catch(() => {}); }

  async pickBranch(i) {
    const prev = this.state.branch;
    this.setState({ branch: i });
    try { await call('POST', '/me', { branch: this.data.branches[i].id }); await this.refresh(); } catch { this.setState({ branch: prev, offline: true }); }
  }

  async share() {
    const x = texts(this.state.lang), after = this.state.after || 'home';
    this.setState({ busy: true, notice: '' });
    try {
      await call('POST', '/me', { consent: true });
      if (tg.canShareContact) {
        if (!await tg.shareContact()) return this.setState({ busy: false });
      } else if (this.data.dev && !tg.initData) {
        await call('POST', '/dev-phone', { phone: '+7 701 000 11 22' });
      } else return this.setState({ busy: false, notice: x.oldTg });
      // Номер приходит боту отдельным сообщением, ждём его на сервере
      for (let i = 0; i < 12; i++) {
        await this.refresh();
        if (this.data.me.phone) { store.set('seen', true); return this.set({ busy: false, screen: after, after: null }); }
        await new Promise((r) => setTimeout(r, 1000));
      }
      this.setState({ busy: false, notice: x.noPhone });
    } catch (e) { this.fail(e); }
  }

  async placeOrder(o) {
    const s = this.state, { me, branches } = this.data;
    if (s.busy) return;
    if (!me.phone || !me.consent) return this.set({ screen: 'onboard', after: 'cart', agree: me.consent });
    this.setState({ busy: true, notice: '' });
    if (me.botBlocked || !store.get('askedWrite', false)) {
      store.set('askedWrite', true);
      if (await tg.askToWrite()) call('POST', '/me', { canWrite: true }).catch(() => {});
    }
    const payload = { ...o, branch: branches[s.branch].id, inMinutes: [0, 15, 30][s.when] };
    // Ключ меняется только вместе с составом: повтор после обрыва связи не создаст второй заказ
    const sig = JSON.stringify(payload);
    if (this.attempt?.sig !== sig) this.attempt = { sig, key: crypto.randomUUID() };
    try {
      const order = await call('POST', '/orders', { ...payload, key: this.attempt.key });
      this.attempt = null;
      tg.buzz('success');
      this.set({ busy: false, cart: [], when: 0, useGift: true, order, screen: 'status' });
      await this.refresh();
      this.plan();
    } catch (e) {
      if (['phone_required', 'consent_required'].includes(e.code)) return this.set({ busy: false, screen: 'onboard', after: 'cart' });
      if (e.code !== 'network') { this.attempt = null; await this.refresh(); }
      if (['closed', 'paused', 'offline', 'soon'].includes(e.code)) return this.setState({ busy: false }); // причину покажет состояние кофейни
      this.fail(e);
    }
  }

  async cancel(o) {
    this.setState({ busy: true, notice: '' });
    try {
      const order = await call('POST', `/orders/${o.id}/cancel`);
      this.setState({ busy: false, asking: false, order });
    } catch (e) { this.fail(e); this.setState({ asking: false }); }
    this.refresh();
  }

  async openOrders() {
    this.set({ screen: 'orders', history: null });
    try { this.setState({ history: await call('GET', '/orders') }); } catch (e) { this.fail(e); }
  }

  async wipe() {
    this.setState({ busy: true, notice: '' });
    try {
      await call('DELETE', '/me');
      clearTimeout(this.timer);
      try { for (const k of ['cart', 'seen', 'askedWrite']) localStorage.removeItem('qara.' + k); } catch { /* хранилища нет */ }
      this.setState({ phase: 'wiped' });
    } catch (e) { this.fail(e); this.setState({ wiping: false }); }
  }

  // ───── Отрисовка ─────
  Boot(phase) {
    const x = texts(this.state.lang);
    const cup = html`<img src="assets/img/0b763b3ba8b7341e4de67bef325856f9.webp" alt="" />`;
    if (phase === 'loading') return html`<div class="boot wait" role="status" aria-label="Қосымша ашылып жатыр">${cup}<h1>Qara Coffee</h1></div>`;
    if (phase === 'wiped') return html`<div class="boot">${cup}<div>${x.wiped}</div></div>`;
    if (phase === 'outside') return html`<div class="boot">${cup}<div>Қосымшаны Telegram-дағы бот арқылы ашыңыз.<br />Откройте приложение через бота в Telegram.</div></div>`;
    return html`<div class="boot">${cup}<div>Байланыс жоқ. Интернетті тексеріңіз.<br />Нет связи. Проверьте интернет.</div><button type="button" onClick=${() => this.boot()}>Қайталау / Повторить</button></div>`;
  }

  render(_, s) {
    if (s.phase !== 'ready') return this.Boot(s.phase);
    const d = s.data, w = Math.min(s.vw, MAX_WIDTH), k = w / WIDTH, inset = tg.insets(), x = texts(s.lang);
    const o = s.order;
    const st = { ...s, ...(o ? { orderNo: o.number, step: STEP[o.status] ?? 0, statusTitle: x.title[o.status] } : {}) };
    const v = compute(st, this.set, this.api, Math.round(s.vh / k), {
      live: true, categories: d.menu.categories, items: d.menu.items, branches: d.branches, usual: d.usual,
      insetTop: inset.top / k, insetBottom: inset.bottom / k, ownBack: !tg.hasBack
    });
    const shopText = v.emptyCart || v.shop.open ? '' : v.shop.text;
    Object.assign(v, {
      x, privacyUrl: d.privacyUrl, openPolicy: () => tg.openLink(d.privacyUrl),
      share: () => this.share(), skip: () => { store.set('seen', true); this.set({ screen: s.after || 'home', after: null }); },
      active: d.orders.filter((q) => ACTIVE.includes(q.status)), showOrders: d.hasOrders || d.me.consent,
      openOrder: (q) => this.set({ order: q, screen: 'status' }), openOrders: () => this.openOrders(),
      cancel: (q) => this.cancel(q), wipe: () => this.wipe(),
      place: (q) => { const b = d.branches.find((y) => y.id === q.branch); return b ? b[s.lang] : ''; },
      notice: shopText || s.notice || (v.stopped ? x.err.stopped : ''), payOff: !v.emptyCart && (s.busy || !v.shop.open || v.stopped),
      hideSteps: !!o && !(o.status in STEP)
    });
    v.homeExtra = html`<${HomeExtra} v=${v} />`;
    v.statusCard = o && html`<${StatusCard} v=${v} o=${o} st=${s} set=${this.set} />`;
    return html`<div class="live" style=${`background:${v.th.paper}`}>
      <div class="live-scale" style=${`left:${(s.vw - w) / 2}px;width:${WIDTH}px;height:${v.H}px;transform:scale(${k})`}><${PhoneApp} v=${v} st=${s} set=${this.set} views=${VIEWS} /></div>
      ${s.offline && html`<div class="netbar" role="status" style=${`top:${inset.top + 8}px`}>${s.lang === 'kk' ? 'Байланыс жоқ, деректер ескіруі мүмкін' : 'Нет связи, данные могут отставать'}</div>`}
    </div>`;
  }
}

render(html`<${App} />`, document.getElementById('root'));
