// Qara Coffee — логика прототипа приложения (перенесена из макета в Design canvas).
// compute(state, api) возвращает все значения, которые нужны экранам.

import { DEMO } from './demo-data.js';
import { addonsOf, lineKey, unitPrice } from './price.js';

export const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
export const PLATFORMS = ['ios', 'android', 'telegram'];
export const SCREENS = ['onboard', 'chat', 'home', 'menu', 'product', 'cart', 'status', 'garden', 'places', 'news'];

export const QR = 'M0 0h1v1h-1zM1 0h1v1h-1zM2 0h1v1h-1zM3 0h1v1h-1zM4 0h1v1h-1zM5 0h1v1h-1zM6 0h1v1h-1zM9 0h1v1h-1zM10 0h1v1h-1zM11 0h1v1h-1zM14 0h1v1h-1zM15 0h1v1h-1zM16 0h1v1h-1zM17 0h1v1h-1zM18 0h1v1h-1zM19 0h1v1h-1zM20 0h1v1h-1zM0 1h1v1h-1zM6 1h1v1h-1zM10 1h1v1h-1zM12 1h1v1h-1zM14 1h1v1h-1zM20 1h1v1h-1zM0 2h1v1h-1zM2 2h1v1h-1zM3 2h1v1h-1zM4 2h1v1h-1zM6 2h1v1h-1zM8 2h1v1h-1zM9 2h1v1h-1zM11 2h1v1h-1zM12 2h1v1h-1zM14 2h1v1h-1zM16 2h1v1h-1zM17 2h1v1h-1zM18 2h1v1h-1zM20 2h1v1h-1zM0 3h1v1h-1zM2 3h1v1h-1zM3 3h1v1h-1zM4 3h1v1h-1zM6 3h1v1h-1zM8 3h1v1h-1zM10 3h1v1h-1zM12 3h1v1h-1zM14 3h1v1h-1zM16 3h1v1h-1zM17 3h1v1h-1zM18 3h1v1h-1zM20 3h1v1h-1zM0 4h1v1h-1zM2 4h1v1h-1zM3 4h1v1h-1zM4 4h1v1h-1zM6 4h1v1h-1zM8 4h1v1h-1zM10 4h1v1h-1zM11 4h1v1h-1zM12 4h1v1h-1zM14 4h1v1h-1zM16 4h1v1h-1zM17 4h1v1h-1zM18 4h1v1h-1zM20 4h1v1h-1zM0 5h1v1h-1zM6 5h1v1h-1zM8 5h1v1h-1zM12 5h1v1h-1zM14 5h1v1h-1zM20 5h1v1h-1zM0 6h1v1h-1zM1 6h1v1h-1zM2 6h1v1h-1zM3 6h1v1h-1zM4 6h1v1h-1zM5 6h1v1h-1zM6 6h1v1h-1zM8 6h1v1h-1zM10 6h1v1h-1zM12 6h1v1h-1zM14 6h1v1h-1zM15 6h1v1h-1zM16 6h1v1h-1zM17 6h1v1h-1zM18 6h1v1h-1zM19 6h1v1h-1zM20 6h1v1h-1zM8 7h1v1h-1zM10 7h1v1h-1zM11 7h1v1h-1zM12 7h1v1h-1zM0 8h1v1h-1zM2 8h1v1h-1zM3 8h1v1h-1zM4 8h1v1h-1zM5 8h1v1h-1zM6 8h1v1h-1zM10 8h1v1h-1zM12 8h1v1h-1zM14 8h1v1h-1zM15 8h1v1h-1zM16 8h1v1h-1zM17 8h1v1h-1zM18 8h1v1h-1zM0 9h1v1h-1zM1 9h1v1h-1zM4 9h1v1h-1zM5 9h1v1h-1zM7 9h1v1h-1zM9 9h1v1h-1zM10 9h1v1h-1zM12 9h1v1h-1zM14 9h1v1h-1zM15 9h1v1h-1zM1 10h1v1h-1zM2 10h1v1h-1zM6 10h1v1h-1zM7 10h1v1h-1zM10 10h1v1h-1zM11 10h1v1h-1zM13 10h1v1h-1zM14 10h1v1h-1zM15 10h1v1h-1zM17 10h1v1h-1zM18 10h1v1h-1zM19 10h1v1h-1zM20 10h1v1h-1zM1 11h1v1h-1zM2 11h1v1h-1zM3 11h1v1h-1zM4 11h1v1h-1zM5 11h1v1h-1zM8 11h1v1h-1zM9 11h1v1h-1zM13 11h1v1h-1zM19 11h1v1h-1zM0 12h1v1h-1zM2 12h1v1h-1zM4 12h1v1h-1zM6 12h1v1h-1zM8 12h1v1h-1zM11 12h1v1h-1zM14 12h1v1h-1zM15 12h1v1h-1zM17 12h1v1h-1zM18 12h1v1h-1zM20 12h1v1h-1zM8 13h1v1h-1zM10 13h1v1h-1zM11 13h1v1h-1zM12 13h1v1h-1zM15 13h1v1h-1zM16 13h1v1h-1zM18 13h1v1h-1zM0 14h1v1h-1zM1 14h1v1h-1zM2 14h1v1h-1zM3 14h1v1h-1zM4 14h1v1h-1zM5 14h1v1h-1zM6 14h1v1h-1zM9 14h1v1h-1zM12 14h1v1h-1zM14 14h1v1h-1zM17 14h1v1h-1zM19 14h1v1h-1zM20 14h1v1h-1zM0 15h1v1h-1zM6 15h1v1h-1zM8 15h1v1h-1zM10 15h1v1h-1zM11 15h1v1h-1zM12 15h1v1h-1zM15 15h1v1h-1zM17 15h1v1h-1zM20 15h1v1h-1zM0 16h1v1h-1zM2 16h1v1h-1zM3 16h1v1h-1zM4 16h1v1h-1zM6 16h1v1h-1zM8 16h1v1h-1zM12 16h1v1h-1zM17 16h1v1h-1zM18 16h1v1h-1zM19 16h1v1h-1zM0 17h1v1h-1zM2 17h1v1h-1zM3 17h1v1h-1zM4 17h1v1h-1zM6 17h1v1h-1zM8 17h1v1h-1zM10 17h1v1h-1zM12 17h1v1h-1zM15 17h1v1h-1zM16 17h1v1h-1zM18 17h1v1h-1zM0 18h1v1h-1zM2 18h1v1h-1zM3 18h1v1h-1zM4 18h1v1h-1zM6 18h1v1h-1zM8 18h1v1h-1zM10 18h1v1h-1zM11 18h1v1h-1zM18 18h1v1h-1zM0 19h1v1h-1zM6 19h1v1h-1zM9 19h1v1h-1zM15 19h1v1h-1zM20 19h1v1h-1zM0 20h1v1h-1zM1 20h1v1h-1zM2 20h1v1h-1zM3 20h1v1h-1zM4 20h1v1h-1zM5 20h1v1h-1zM6 20h1v1h-1zM8 20h1v1h-1zM9 20h1v1h-1zM10 20h1v1h-1zM11 20h1v1h-1zM17 20h1v1h-1zM18 20h1v1h-1z';

// Сезонная новинка на главной: позиция меню, которую она рекламирует
const PROMO = { spring: 'icematcha', summer: 'bumble', autumn: 'mochaccino', winter: 'flowerlatte' };

/**
 * st   — состояние приложения (см. base в app.js и miniapp/main.js)
 * set  — частичное обновление состояния
 * api  — { timers: [] }; в рабочем приложении ещё placeOrder(order)
 * H0   — фактическая высота экрана телефона (в css-пикселях макета)
 * data — меню, добавки, новости, кофейни, «как обычно» и promo (вечерняя скидка, см. js/price.js). live: true включает режим рабочего приложения:
 *        без нарисованной шапки Telegram, с оплатой при получении и статусом с сервера.
 */
export function compute(st, set, api, H0, data = DEMO) {
  const live = !!data.live;
  const pf = st.platform, ios = pf === 'ios', an = pf === 'android', tg = pf === 'telegram';
  const lang = st.lang, L = (k, r) => (lang === 'kk' ? k : r);
  const screen = st.screen;
  const stamps = Math.max(0, Math.min(6, st.stamps));
  const money = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ' ') + ' ₸';
  const se = st.season, win = se === 'winter', aut = se === 'autumn', spr = se === 'spring', S = (a, b, c, d) => (win ? b : aut ? c ?? a : spr ? d ?? a : a);
  const LI = S('#D3DE9C', '#D5E6EA', '#EBDDA6', '#CDE7BD'), PK = S('#F2B1BC', '#BE2F26', '#E88B5A', '#F3B8C4'), YE = '#F5C433', RV = S('#A9C9DD', '#A9D0DC', '#C6CF97', '#A8DCDD'), DP = '#0C4A24', BL = S('#2548A8', '#1D6B57', '#8A2F27', '#17798C'), CO = S('#EE7F62', '#8FC3AB', '#DDA15E', '#F29A7C'), CR = S('#F5F7E6', '#F3F8F8', '#F7F4E0', '#F6FAF1'), INK = '#10301B', W = '#FFFDF3';
  const TONE = { LI, PK, YE, RV, DP, BL, CO };
  const DATA = data.items.map((d) => ({ ...d, name: L(d.kk, d.ru), bg: TONE[d.color] || LI, v: d.variants }));
  const by = (id) => DATA.find((d) => d.id === id) || DATA[0];
  const dark = (c) => c === DP || c === BL || (win && c === PK);
  const cat = st.cat;
  const go = (s) => () => set({ screen: s });
  const cats = data.categories.map((c) => { const bg = TONE[c.color] || LI, on = c.id === cat; return { id: c.id, name: L(c.kk, c.ru), img: c.img, bg, fg: dark(bg) ? W : INK, on, line: on ? '#D93A2B' : 'transparent', tab: on ? INK : '#4A6350', open: () => set({ cat: c.id, screen: 'menu' }) }; });
  const variant = (d, sz) => d.v.find((x) => x.size === sz);
  const ADDONS = data.addons || [], promo = data.promo || null;
  const cost = (l) => unitPrice(by(l.id), l, ADDONS, promo) || { base: 0, add: 0, off: 0, full: 0, price: 0 };
  const priceOf = (l) => cost(l).price;
  const inPromo = (d) => !!promo && promo.cats.includes(d.cat);
  // Добавка доступна, если подходит к напитку и не в стоп-листе
  const addonOk = (d, id) => (d.addons || []).includes(id) && ADDONS.some((a) => a.id === id && !a.stop);
  const addonNames = (l) => addonsOf(l).map((id) => ADDONS.find((a) => a.id === id)).filter(Boolean).map((a) => L(a.kk, a.ru).toLowerCase());
  const range = (v, f = (x) => x.price) => { const a = v.map(f).sort((x, y) => x - y), lo = a[0], hi = a[a.length - 1]; return lo === hi ? money(lo) : money(lo).replace(/\s₸$/, '') + ' – ' + money(hi); };
  const first = (d) => d.v[d.v.length - 1].size;
  const items = DATA.filter((d) => d.cat === cat).map((d) => ({ id: d.id, name: d.name, img: d.img, bg: d.bg, fg: dark(d.bg) ? W : INK, orn: dark(d.bg) ? S('#A9BE63', '#D5E6EA', '#EBDDA6', '#CDE7BD') : W, price: d.stop ? L('Қазір жоқ', 'Нет в наличии') : range(d.v, (x) => priceOf({ id: d.id, size: x.size })), old: inPromo(d) && promo.now && !d.stop ? range(d.v) : '', tag: inPromo(d) && !d.stop ? (promo.now ? '−' + promo.percent + '%' : L(promo.from + '-ден −' + promo.percent + '%', 'с ' + promo.from + ' −' + promo.percent + '%')) : '', stop: d.stop, open: () => set({ item: d.id, size: first(d), decaf: false, addons: [], qty: 1, screen: 'product' }) }));
  const cur = by(st.item), size = st.size === undefined || !variant(cur, st.size) ? first(cur) : st.size, canDecaf = cur.v.some((x) => x.decaf != null), decaf = canDecaf && !!st.decaf, qty = st.qty ?? 1;
  const extras = (cur.addons || []).map((id) => ADDONS.find((a) => a.id === id)).filter((a) => a && !a.stop), picked = extras.filter((a) => (st.addons || []).includes(a.id)).map((a) => a.id);
  const unit = cost({ id: cur.id, size, decaf, addons: picked });
  // Молоко выбирают одно, остальных добавок можно несколько
  const flip = (a) => () => set({ addons: picked.includes(a.id) ? picked.filter((id) => id !== a.id) : [...picked.filter((id) => a.grp !== 'milk' || ADDONS.find((x) => x.id === id).grp !== 'milk'), a.id] });
  const addonGroups = [['milk', L('Сүт', 'Молоко')], ['extra', L('Қосымша', 'Добавки')]].map(([grp, title]) => ({ grp, title, list: extras.filter((a) => a.grp === grp).map((a) => { const on = picked.includes(a.id); return { id: a.id, name: L(a.kk, a.ru), price: '+' + money(a.price), on, bg: on ? DP : 'transparent', fg: on ? W : INK, flip: flip(a) }; }) })).filter((g) => g.list.length);
  const offer = !inPromo(cur) || cur.stop ? '' : promo.now ? L('Кешкі жеңілдік −' + promo.percent + '%', 'Вечерняя скидка −' + promo.percent + '%') : L(promo.from + '-ден кейін жеңілдік ' + promo.percent + '%', 'После ' + promo.from + ' скидка ' + promo.percent + '%');
  const szName = (k) => (k === 's' ? L('Шәйнек', 'Чайник') : k + ' мл');
  const p = { name: cur.name, img: cur.img, bg: cur.bg, stop: cur.stop, addons: addonGroups, offer, old: unit.off ? money(unit.full) : '', now: money(unit.price), isCoffee: cur.stamp, canDecaf, hasSizes: cur.v.some((x) => x.size !== ''), sizes: cur.v.map((x) => ({ k: x.size, label: szName(x.size), price: money(priceOf({ id: cur.id, size: x.size, decaf })), on: x.size === size, bg: x.size === size ? DP : 'transparent', fg: x.size === size ? W : INK, pick: () => set({ size: x.size }) })) };
  const known = (l) => DATA.some((d) => d.id === l.id && variant(d, l.size));
  const raw = st.cart.filter(known).map((l) => { const c = cost(l); return { ...l, addons: addonsOf(l), u: c.price, off: c.off, gift: c.base - c.off }; });
  const put = (list, x) => { const i = list.findIndex((l) => lineKey(l) === lineKey(x)); return i < 0 ? [...list, x] : list.map((l, j) => (j === i ? { ...l, n: l.n + x.n } : l)); };
  const bump = (i, d) => () => set({ cart: raw.map((l, j) => (j === i ? { ...l, n: l.n + d } : l)).filter((l) => l.n > 0) });
  const cart = raw.map((l, i) => { const d = by(l.id); const gone = l.addons.some((id) => !addonOk(d, id)); return { key: lineKey(l), name: d.name, img: d.img, bg: d.bg, stop: d.stop || gone, stopText: d.stop || !gone ? L('Қазір жоқ', 'Нет в наличии') : L('Қосымшасы таусылды', 'Добавка закончилась'), old: l.off ? money((l.u + l.off) * l.n) : '', opt: [l.size ? szName(l.size) : '', l.decaf ? 'декаф' : '', ...addonNames(l)].filter(Boolean).join(', '), sum: money(l.u * l.n), n: l.n, inc: bump(i, 1), dec: bump(i, -1) }; });
  const count = raw.reduce((a, l) => a + l.n, 0), sub = raw.reduce((a, l) => a + l.n * l.u, 0);
  const coffees = raw.filter((l) => by(l.id).stamp), cups = coffees.reduce((a, l) => a + l.n, 0);
  const giftReady = st.stamps >= 6 && cups > 0, gift = giftReady && st.useGift !== false, giftPrice = giftReady ? Math.min(...coffees.map((l) => l.gift)) : 0, total = sub - (gift ? giftPrice : 0);
  const usualRaw = (data.usual || []).filter(known), usualOk = usualRaw.length > 0 && usualRaw.length === (data.usual || []).length && usualRaw.every((l) => !by(l.id).stop && addonsOf(l).every((id) => addonOk(by(l.id), id)));
  const usual = usualOk ? { imgs: usualRaw.slice(0, 2).map((l) => by(l.id).img), what: live ? usualRaw.map((l) => by(l.id).name + (l.size ? ' ' + szName(l.size) : '') + addonNames(l).map((n) => ' + ' + n).join('') + (l.n > 1 ? ' × ' + l.n : '')).join(', ') : L('Latte 450 мл, ванильді круассан', 'Латте 450 мл, ванильный круассан'), sum: money(usualRaw.reduce((a, l) => a + priceOf(l) * l.n, 0)) } : null;
  const BR = data.branches.map((b) => ({ ...b, name: L(b.kk, b.ru), short: L(b.shortKk, b.shortRu) }));
  const bi = Math.max(0, Math.min(BR.length - 1, Number(st.branch) || 0)), kitty = !!BR[bi].cat, meow = !!st.meow, branch = { name: BR[bi].name, short: BR[bi].short };
  // Почему кофейня сейчас не принимает заказы (приходит с сервера)
  const closedText = (b) => ({ soon: L('Жақында қосылады', 'Скоро подключим'), closed: L('Қазір жабық', 'Сейчас закрыто') + (b.hours ? ', ' + b.hours : ''), paused: L('Тапсырыс қабылдау уақытша тоқтатылды', 'Приём заказов на паузе'), offline: L('Тапсырыс қабылдау уақытша тоқтатылды', 'Приём заказов на паузе') })[b.state];
  const shop = { open: !live || BR[bi].state === 'open', text: live ? closedText(BR[bi]) : '' };
  const places = BR.map((b, i) => { const on = i === bi, soon = live && b.state === 'soon'; return { name: b.name, note: live ? closedText(b) || L('Ашық, ', 'Открыто, ') + b.hours : b.cat ? L('Мұнда мысық тұрады', 'Здесь живёт наш кот') : L(b.noteKk, b.noteRu), kit: b.cat, h: b.cat ? 84 : 57, on, soon, bg: i % 2 ? LI : CR, bbg: on ? DP : 'transparent', bfg: on ? W : INK, act: on ? L('Осында', 'Здесь') : L('Таңдау', 'Выбрать'), pick: () => (api.pickBranch ? api.pickBranch(i) : set({ branch: i })) }; });
  const seg = (arr, key) => arr.map((x, i) => ({ label: x, on: (st[key] ?? 0) === i, bg: (st[key] ?? 0) === i ? DP : 'transparent', fg: (st[key] ?? 0) === i ? W : INK, ring: (st[key] ?? 0) === i ? '8px' : '2px', pick: () => set({ [key]: i }) }));
  const step = st.step ?? 1, bird = Math.max(0, step);
  const stepNames = [L('Қабылданды', 'Принят'), L('Дайындау', 'Готовим'), L('Дайын', 'Готов')];
  const FL = ['assets/img/1121ada8c7aa7ada6efed8b75471267e.webp', 'assets/img/47c49e002aae7395ac07f690aded7e86.webp', 'assets/img/6c199e0a363bfd532c07d53e62418542.webp', 'assets/img/2e09fde50888927a14ade9db1b8a1279.webp', 'assets/img/71386988d966589efabebf650ade77bd.webp', 'assets/img/47c49e002aae7395ac07f690aded7e86.webp'];
  const POS = [['4%', 196, 78], ['27%', 214, 74], ['50%', 204, 78], ['74%', 190, 78], ['10%', 52, 104], ['38%', 40, 104], ['67%', 46, 112]];
  const tulips = [0, 1, 2, 3, 4, 5, 6].map((i) => ({ img: i === 6 ? 'assets/img/2693e04d7dec6256ab77f330306f1f78.webp' : i < stamps ? FL[i] : 'assets/img/616abe612dc6ac45fe8e43c4de72adb9.webp', delay: i * 0.07 + 's', x: POS[i][0], y: POS[i][1] - (ios || live ? 40 : 0), w: POS[i][2] }));
  const left = 6 - stamps;
  const DIP = [[34, 98], [92, 54], [148, 60], [208, 76], [226, 124], [318, 120], [338, 56]];
  const sky = (k, on, g) => DIP.map((q, i) => { const w = i === 6 ? g : on; return { img: i === 6 ? 'assets/img/0fa78e1289ebe03d0b5919ea5f52d9cc.webp' : i < stamps ? 'assets/img/a0eb05ee311148fc34767933a4ee09cc.webp' : 'assets/img/02981571ef8cdb4d3a1e7eed0d171845.webp', x: (q[0] / 3.9).toFixed(1) + '%', y: Math.round(q[1] * k), w, m: -w / 2, mt: -w / 2 }; });
  const path = (k, n) => DIP.slice(0, n).map((q, i) => (i ? 'L' : 'M') + q[0] + ' ' + Math.round(q[1] * k)).join('');
  const full = (k) => path(k, 7) + 'L208 ' + Math.round(76 * k);
  const FC = aut ? ['#8A2F27', '#E2892B', '#C8582B'] : ['#FFFDF8', '#EE8FA5', '#FBD9DF'];
  const flakes = se === 'summer' ? [] : [[6, 6, 11, 2], [17, 4, 15, 9], [28, 5, 12, 6], [41, 7, 10, 1], [52, 4, 16, 12], [63, 5, 13, 4], [74, 6, 11, 8], [86, 4, 14, 3], [94, 5, 12, 10]].filter((q, i) => win || i % 2 === 0).map((q, i) => ({ x: q[0] + '%', s: win ? q[1] : q[1] + 5, h: win ? q[1] : q[1] + 2, r: win ? '50%' : aut ? '0 80% 0 80%' : '60% 40% 60% 40%', c: win ? '#FFFFFF' : FC[i % 3], t: q[2] + 's', d: '-' + q[3] + 's' }));
  const fl = (cx, cy, r) => [0, 1, 2, 3, 4, 5].map((n) => { const a = n * Math.PI / 3, P = (d, b) => (cx + d * Math.sin(a + b)).toFixed(1) + ' ' + (cy - d * Math.cos(a + b)).toFixed(1); return 'M' + cx + ' ' + cy + 'L' + P(r, 0) + 'M' + P(r * .5, 0) + 'L' + P(r * .85, .45) + 'M' + P(r * .5, 0) + 'L' + P(r * .85, -.45); }).join('');
  const NAV = [['home', L('Басты', 'Главная'), 'M3 20v-6c0-4 5-9 9-9s9 5 9 9v6ZM9.5 20v-5h5v5M3 13.5h18M10 5c.5-2 3.5-2 4 0'], ['menu', L('Мәзір', 'Меню'), 'M5 8h14l-1.6 12.5H6.6ZM4 8l1.5-4h13L20 8M8 13h8'], ['garden', S(L('Гүлзар', 'Цветник'), L('Аспан', 'Небо'), L('Бақ', 'Сад'), L('Өрік', 'Урюк')), S('M12 13C7.5 12.5 6 9 7 4l3 2.5L12 3l2 3.5L17 4c1 5-.5 8.5-5 9ZM12 13v8.5M12 20c-3.5 0-5.5-1.5-6-4 3 0 5 1 6 4ZM12 20c3.5 0 5.5-1.5 6-4-3 0-5 1-6 4Z', 'M12 2.5 14.5 8.9 21.3 9.3 16 13.6 17.8 20.2 12 16.5 6.2 20.2 8 13.6 2.7 9.3 9.5 8.9Z', 'M12 8C9 5.5 4.5 7 4.5 12.5c0 4.5 3 8 5 8 1.2 0 1.5-.6 2.5-.6s1.3.6 2.5.6c2 0 5-3.5 5-8C19.5 7 15 5.5 12 8ZM12 8c0-2 .8-3.8 2.5-5', 'M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5ZM12 9.5C10 6 10.5 3 12 2.5c1.5.5 2 3.5 0 7ZM14.4 11.2c2.3-3 5-4 6-2.8.3 1.6-2 3.6-6 2.8ZM13.5 14.1c3.6 1.3 5.2 3.8 4.3 5.1-1.5.6-4-1-4.3-5.1ZM10.5 14.1c-.3 4.1-2.8 5.7-4.3 5.1-.9-1.3.7-3.8 4.3-5.1ZM9.6 11.2c-4 .8-6.3-1.2-6-2.8 1-1.2 3.7-.2 6 2.8Z')], ['places', L('Мекенжай', 'Адреса'), 'M12 21.5C6.5 15.5 4.5 12.5 4.5 9.5a7.5 7.5 0 0 1 15 0c0 3-2 6-7.5 12ZM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z']];
  const nav = NAV.map((n) => { const on = n[0] === screen; return { id: n[0], label: n[1], d: n[2], go: go(n[0]), cur: on ? 'page' : 'false', bg: on ? S('#D3DE9C', '#CFE6EC', '#F2C766', '#BFE3B0') : 'transparent', fg: on ? INK : W, abg: on ? DP : 'transparent', afg: on ? W : INK, tfg: on ? DP : '#5B7060' }; });
  const th = { paper: CR, soft: S('#DDE6B4', '#D5E6EA', '#EBDDA6', '#D6ECC8'), line: S('#CBD79B', '#BFD5DB', '#DCCB8E', '#BFDDB0'), bar: S('#E3EBC3', '#DCEAED', '#F0E4B4', '#DDF0D2'), card: S('#F5F7E6', '#D5E6EA', '#F7F4E0', '#D6ECC8'), on: S('#0C3A1D', '#FFFDF3'), onInk: S(INK, '#FFFDF3'), strip: S('#F2B1BC', '#A9D0DC', '#E88B5A', '#F3B8C4'), banner: S('#2548A8', '#BE2F26', '#8A2F27', '#17798C'), place: S('#F5C433', '#A9D0DC', '#F0B849', '#A8DCDD'), gBg: S(DP, CR, DP, CR), gInk: S(W, INK, W, INK), gHi: S('#F9DB72', '#B3291E', '#F9DB72', '#116273'), ground: 'transparent' };
  const im = { winter: { on: 'assets/img/9cb9b38124af7eee5a3ab56e4e9fd80d.webp', home: 'assets/img/76dc2dff6b970473529102587077667c.webp', sky: 'assets/img/6ce4c6d04213b33ec2447c6fbff666ab.webp', status: 'assets/img/39329ba45aa3204dcb9f2c8d65f9122d.webp', bird: 'assets/img/fc7782821eba4fcc50af351888d45cff.webp', horse: 'assets/img/29e44d7ac8c2f5f53f42a73e6e8713ad.webp', yurt: 'assets/img/72d3c4eed65ff55963a6375e729a2316.webp', mini: 'assets/img/a0eb05ee311148fc34767933a4ee09cc.webp', cat: 'assets/img/a65c9b316dbefe8a30a7a5edfce8d754.webp', promo: 'assets/img/2a90b9ef36ce5e4719705054b3b40634.webp', cup: 'assets/img/0b763b3ba8b7341e4de67bef325856f9.webp' }, summer: { on: 'assets/img/de1d301ca536e6e360cc98bfd2d97f07.webp', home: 'assets/img/23eacc48b4dbb01d2a673003e027da3b.webp', sky: 'assets/img/6a0b1bdb54d4b7984b3a7a2bfc363e77.webp', status: 'assets/img/856395e391a9b73d3e0c3f4e93132ca7.webp', bird: 'assets/img/ef4c927a1bf8bb0872d7c28f95dc91be.webp', horse: 'assets/img/06a188b802834f4a998ebf0c704d1e01.webp', yurt: 'assets/img/0c861aa21ae8fe8d9207312a0b6437ea.webp', mini: 'assets/img/1121ada8c7aa7ada6efed8b75471267e.webp', cat: 'assets/img/9320ca90bd963dd6b7b67978fe6b02b7.webp', promo: 'assets/img/cdf8372f94ac99d7bf1b6f7d7697422c.webp', cup: 'assets/img/76d1781654e917d5980c4cb2c71cce5b.webp' }, autumn: { on: 'assets/img/d881dd7d782b0d2df6b79ab8c397f61f.webp', home: 'assets/img/63f7c472040b3cf18ecbef108f8e6f8c.webp', sky: 'assets/img/e84c0dc6eae5f231a218c8cf9ffa2a1d.webp', status: 'assets/img/454fa6b001e8c201de7d31fe2fdcd9ab.webp', bird: 'assets/img/237765c017b175621f1e7e0a703a20ac.webp', horse: 'assets/img/a6b96e94d18eb04246310259d62c3dd8.webp', yurt: 'assets/img/0c861aa21ae8fe8d9207312a0b6437ea.webp', mini: 'assets/img/608acbaa8d7d4e95d52f273731f9fd5b.webp', cat: 'assets/img/5d54da7a085b0b93895af3cb669daf46.webp', promo: 'assets/img/cb152a79ad19719506aaa3540de6d28d.webp', cup: 'assets/img/e83d92d539caaa415773c1e86c641b6d.webp' }, spring: { on: 'assets/img/c4d3dcb7b53b58388f849e7b0a20dd4b.webp', home: 'assets/img/273b631c79694ac17c269515f8621a10.webp', sky: 'assets/img/208dfdf189e95c2d61c14d52c178c4d7.webp', status: 'assets/img/3d0e3943148337b82e227100fd190790.webp', bird: 'assets/img/d0afdda564230e9b6f5e3f9f2c61e340.webp', horse: 'assets/img/704658a26e7820945104ff2eb7784261.webp', yurt: 'assets/img/27e4d482eda3159361c250b47595c0dc.webp', mini: 'assets/img/207fafaa49bff3854f8d7ad83edfea4f.webp', cat: 'assets/img/918dd2479956234fc50b907560b00eb2.webp', promo: 'assets/img/73f83c35a2a2227c89c86b1327920b45.webp', cup: 'assets/img/c14d67abf82fded072c90bc783f51587.webp' } }[se];
  // Новости. Текст о скидке собирается из её настроек, а без скидки такой новости нет
  const fill = (s) => s.replaceAll('{percent}', promo?.percent).replaceAll('{from}', promo?.from).replaceAll('{cats}', () => data.categories.filter((c) => promo?.cats.includes(c.id)).map((c) => L(c.kk, c.ru).toLowerCase()).join(', '));
  const NEWS_BG = [YE, RV, PK, LI];
  const news = (data.news || []).filter((n) => !n.evening || (promo && promo.cats.length)).map((n, i) => {
    const bg = NEWS_BG[i % 4], kind = n.link.split(':')[0], shopOf = n.branch && data.branches.find((b) => b.id === n.branch);
    const open = { menu: () => set({ cat: n.link.slice(5), screen: 'menu' }), garden: go('garden'), places: go('places') }[kind];
    return {
      id: n.id, img: n.img, bg, fg: dark(bg) ? W : INK, title: fill(L(n.titleKk, n.titleRu)), text: fill(L(n.textKk, n.textRu)),
      note: live && shopOf?.state === 'soon' ? L('Бұл кофеханада қосымша арқылы тапсырыс әзірге қабылданбайды.', 'Заказ через приложение в этой кофейне пока недоступен.') : '',
      open, tap: open || go('news'), action: { menu: L('Мәзірді ашу', 'Открыть меню'), garden: L('Бонустарымды көру', 'Посмотреть мои бонусы'), places: L('Кофеханаларды көру', 'Посмотреть кофейни') }[kind]
    };
  });
  const tabs = ['home', 'menu', 'garden', 'places'].includes(screen), hasCart = count > 0;
  const pay = () => {
    if (!count) return set({ screen: 'menu' });
    if (live) return api.placeOrder({ lines: raw.map((l) => ({ id: l.id, size: l.size, decaf: l.decaf, addons: l.addons, n: l.n })), total, useGift: gift });
    api.timers.forEach(clearTimeout);
    // Лишние кофе не сгорают, а переходят в следующий круг
    const next = gift ? st.stamps - 6 + cups - 1 : st.stamps + cups;
    set({ screen: 'status', step: 0, orderNo: (st.orderNo || 213) + 1 });
    api.timers = [setTimeout(() => set({ step: 1 }), 1800), setTimeout(() => set({ step: 2, stamps: next, cart: [] }), 5200)];
  };
  // В рабочем приложении шапку рисует сам Telegram: берём раскладку iPhone и сдвигаем её вверх
  const inB = data.insetBottom || 0, top = live ? 14 + (data.insetTop || 0) : tg ? 92 : an ? 40 : 54, up = live ? top - 54 : 0, tgd = tg && !live;
  const W0 = an ? 412 : 390, K = W0 / 412;
  const H = H0 || (an ? 892 : 844);
  const sceneH = up + (win ? (tgd ? 540 : an ? 512 : 506) : aut ? (tgd ? 524 : an ? 500 : 490) : spr ? (tgd ? 530 : an ? 504 : 494) : tgd ? 468 : 446);
  const statusBase = an ? 520 : 484 + up, statusH = Math.max(live ? Math.max(290, top + 240) : 330, Math.min(statusBase, H - (live ? 410 : 360))), homeY = 0;
  const meadowY = (ios || live) && se === 'summer' ? -46 : 0, gardenH = up + (an ? (se === 'summer' ? 560 : 530) : tgd ? 566 : se === 'summer' ? 490 : 500);
  const put2 = (Hh, off, x, y, w) => ({ x: Math.round(x * K - w * .44), y: Math.round(Hh - off - (430 - y) * K - w * 1.347), w });
  const catHome = put2(sceneH, homeY, ...S([222, 322, 62], [172, 398, 62], [204, 386, 64], [170, 302, 50])), catStatus = put2(statusH, 0, 330, 376, 64), catGarden = put2(gardenH, meadowY, ...S([226, 318, 62], [246, 404, 62], [104, 408, 64], [104, 408, 64]));
  // Осень: яблоки, весна: цветы урюка. [подарок, собрано, ещё нет]
  const FRUIT = spr ? ['assets/img/d365db66cb212d7b9fba629404ca4d88.webp', 'assets/img/207fafaa49bff3854f8d7ad83edfea4f.webp', 'assets/img/78926463ae87f944f834aa3163bd008f.webp'] : ['assets/img/363ca6ed1c2f406a8f7aa2d4ab84ace5.webp', 'assets/img/608acbaa8d7d4e95d52f273731f9fd5b.webp', 'assets/img/b06d6627588ca0465c7013e7a7e22fed.webp'];
  const rowA = [0, 1, 2, 3, 4, 5, 6].map((i) => { const g = i === 6, w = g ? 60 : 50; return { img: g ? FRUIT[0] : i < stamps ? FRUIT[1] : FRUIT[2], x: ((i + .5) / 7 * 100).toFixed(1) + '%', y: [20, 24, 14, 20, 24, 16, 22][i], w, m: -w / 2, mt: 0 }; });
  const SPOT = [[84, 168], [146, 132], [212, 116], [280, 146], [122, 222], [190, 190], [262, 218]];
  const bigA = rowA.map((f, i) => { const g = i === 6, w = g ? 84 : 60; return { ...f, w, m: -w / 2, x: (SPOT[i][0] / 4.12).toFixed(1) + '%', y: Math.round(gardenH - (430 - SPOT[i][1]) * K - w * (g ? .8 : .9)) }; });
  const leafD = 'M0 22 C-6 14 -20 16 -24 8 C-18 6 -22 -4 -28 -8 C-18 -10 -14 -8 -10 -6 C-12 -16 -6 -22 0 -32 C6 -22 12 -16 10 -6 C14 -8 18 -10 28 -8 C22 -4 18 6 24 8 C20 16 6 14 0 22Z', petD = [0, 1, 2, 3, 4].map(() => 'M0 0 C-7 -4 -7 -14 0 -15 C7 -14 7 -4 0 0Z');
  const at = (d, x, y, k, r) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (m, a, b) => { const c = Math.cos(r), n = Math.sin(r); return (x + (a * c - b * n) * k).toFixed(1) + ' ' + (y + (a * n + b * c) * k).toFixed(1); });
  const bloomAt = (x, y, k) => petD.map((d, n) => at(d, x, y, k, n * 1.2566)).join('');
  const t = {
    onSub: S(L('Алдын ала тапсырыс беріп, кезексіз алып кетіңіз', 'Закажите заранее и заберите без очереди'), L('Алдын ала тапсырыс беріп, ыстық кофені бірден алыңыз', 'Закажите заранее и сразу заберите горячий кофе')),
    phone: L('Телефон нөміріңіз', 'Номер телефона'), code: L('Код алу', 'Получить код'), later: L('Кейін кіремін', 'Войду позже'), other: L('Русский', 'Қазақша'), otherShort: L('Рус', 'Қаз'),
    garden: S(L('Гүлзар', 'Цветник'), L('Аспан', 'Небо'), L('Бақ', 'Сад'), L('Өрік', 'Урюк')), usual: L('Әдеттегідей', 'Как обычно'), petCat: L('Мысықты сипау', 'Погладить кота'),
    winter: S(L('Жазғы таңдау', 'Летний выбор'), L('Қысқы жаңалық', 'Зимняя новинка'), L('Күзгі жаңалық', 'Осенняя новинка'), L('Көктемгі таңдау', 'Весенний выбор')),
    flower: S(L('Бамбл', 'Бамбл'), L('Гүлді латте', 'Цветочный латте'), L('Моккачино', 'Моккачино'), L('Ice Matcha', 'Айс-матча')),
    flowerSub: S(L('Апельсин шырыны мен эспрессо, 1 100 ₸', 'Апельсиновый сок и эспрессо, 1 100 ₸'), L('Лаванда мен раушан жапырақтары қосылған', 'С лавандой и лепестками розы'), L('Шоколад қосылған жұмсақ кофе', 'Мягкий кофе с шоколадом'), L('Мұзды матча, 450 мл, 1 200 ₸', 'Матча со льдом, 450 мл, 1 200 ₸')),
    menu: L('Мәзір', 'Меню'), back: L('Артқа', 'Назад'),
    plusTulip: S(L('Гүлзарыңызға бір қызғалдақ қосылады', 'Плюс один тюльпан в ваш цветник'), L('Аспаныңызда бір жұлдыз жанады', 'Плюс одна звезда на вашем небе'), L('Бағыңызда бір алма піседі', 'Плюс одно яблоко в вашем саду'), L('Өрігіңізде бір гүл ашылады', 'На вашем урюке раскроется цветок')),
    decaf: L('Кофеинсіз (декаф)', 'Без кофеина (декаф)'), order: L('Тапсырыс', 'Заказ'), empty: L('Себет әзірге бос', 'Корзина пока пуста'), toMenu: L('Мәзірге өту', 'Открыть меню'), pickup: L('Қайдан, қашан алып кетесіз', 'Где и когда заберёте'), payBy: L('Төлем', 'Оплата'), gift: L('Жетінші кофе сыйлық', 'Седьмой кофе в подарок'), showCode: L('Баристаға осы кодты көрсетіңіз', 'Покажите этот код баристе'),
    seeGarden: S(L('Гүлзарды көру', 'Посмотреть цветник'), L('Аспанды көру', 'Посмотреть небо'), L('Бақты көру', 'Посмотреть сад'), L('Өрікті көру', 'Посмотреть урюк')),
    seven: S(L('Жеті қызғалдақ', 'Семь тюльпанов'), L('Жетіқарақшы', 'Семь звёзд'), L('Жеті алма', 'Семь яблок'), L('Өрік гүлдеді', 'Урюк зацвёл')),
    rule: S(L('Әр кофеге бір қызғалдақ өседі. Алтауын жинасаңыз, жетінші кофе тегін.', 'За каждый кофе вырастает тюльпан. Соберите шесть, и седьмой кофе бесплатно.'), L('Әр кофе бір жұлдыз жағады. Алтауын жақсаңыз, жетінші кофе тегін.', 'Каждый кофе зажигает звезду. Зажгите шесть, и седьмой кофе бесплатно.'), L('Әр кофеден бір алма піседі. Алтауы піссе, жетінші кофе тегін.', 'С каждым кофе созревает яблоко. Созреют шесть, и седьмой кофе бесплатно.'), L('Әр кофе өріктің бір бүршігін ашады. Алты гүл ашылса, жетінші кофе тегін.', 'Каждый кофе раскрывает бутон урюка. Раскроются шесть, и седьмой кофе бесплатно.')),
    noStock: L('Қазір жоқ', 'Нет в наличии'), news: L('Жаңалықтар', 'Новости'), allNews: L('Барлығы', 'Все'), noNews: L('Әзірге жаңалық жоқ', 'Новостей пока нет'), myOrders: L('Тапсырыстарым', 'Мои заказы'), useGift: L('Сыйлықты пайдалану', 'Использовать подарок'), pickCode: L('Баристаға осы нөмірді айтыңыз', 'Назовите этот номер баристе'), payOnPickup: L('Кассада алған кезде төлейсіз', 'При получении на кассе'),
    atDesk: L('Кассада төлегенде осы кодты көрсетіңіз', 'Покажите этот код, когда платите на кассе'), places: L('Кофеханалар', 'Кофейни'), cart: L('Себет', 'Корзина'),
    // Telegram-бот
    bot: L('бот', 'бот'),
    botHello: S(L('Сәлем! Осы жерден кофеге тапсырыс беріп, қызғалдақ жинайсыз. Алтауы жиналса, жетінші кофе сыйлық.', 'Привет! Здесь можно заказать кофе и собирать тюльпаны. Соберёте шесть, и седьмой кофе в подарок.'), L('Сәлем! Осы жерден кофеге тапсырыс беріп, жұлдыз жағасыз. Алтауы жанса, жетінші кофе сыйлық.', 'Привет! Здесь можно заказать кофе и зажигать звёзды. Зажжёте шесть, и седьмой кофе в подарок.'), L('Сәлем! Осы жерден кофеге тапсырыс беріп, алма жинайсыз. Алтауы жиналса, жетінші кофе сыйлық.', 'Привет! Здесь можно заказать кофе и собирать яблоки. Соберёте шесть, и седьмой кофе в подарок.'), L('Сәлем! Осы жерден кофеге тапсырыс беріп, өрік гүлін ашасыз. Алты гүл ашылса, жетінші кофе сыйлық.', 'Привет! Здесь можно заказать кофе и раскрывать цветы урюка. Раскроются шесть, и седьмой кофе в подарок.')),
    openApp: L('Қосымшаны ашу', 'Открыть приложение'), ready: L('тапсырыс дайын', 'заказ готов'), readyNote: L('Баристаға кодты көрсетіңіз.', 'Покажите код баристе.'), showQr: L('Кодты көрсету', 'Показать код'), msg: L('Хабарлама', 'Сообщение'), send: L('Жіберу', 'Отправить'),
    botReply: L('Рақмет! Тапсырысты қосымшада рәсімдеу оңай, төмендегі батырманы басыңыз.', 'Спасибо! Заказ удобнее оформить в приложении, нажмите кнопку ниже.'),
    horseAlt: L('Арқасында Qara стаканы бар ат дала үстімен келе жатыр', 'Лошадь со стаканом Qara на спине идёт по степи')
  };
  return {
    th, im, t, se, summer: se === 'summer', snow: se !== 'summer', win, aut, spr, flakes,
    stars: win ? sky(.8, 46, 62) : rowA, bigStars: win ? sky(1.5, 68, 94) : bigA,
    skyLine: win ? full(.8) : 'M0 0', skyLit: win ? path(.8, stamps) : 'M0 0', bigLine: win ? full(1.5) : 'M0 0', bigLit: win ? path(1.5, stamps) : 'M0 0',
    starTop: aut || spr ? top + 142 : top + 126, bigTop: win ? top + 52 : 0, subW: win ? 290 : 240, miniW: win ? 26 : spr ? 24 : 20, birdW: win ? 150 : aut ? 186 : spr ? 172 : 128,
    deco: { on: aut || spr, img: aut ? 'assets/img/733a9cc0ab04e25ebf06af8c059a5aad.webp' : 'assets/img/074826fa26442024d5bd3b46340ec466.webp' }, homeY, kitty, noKitty: !kitty, meow, catHome, catStatus, catGarden,
    branchImg: kitty ? 'assets/img/b2ce0ce51f0e88ebf85674ffca80390a.webp' : im.yurt, branchW: kitty ? 42 : 54,
    petCat: () => { set({ meow: true }); api.timers.push(setTimeout(() => set({ meow: false }), 1600)); },
    patD: win ? fl(20, 22, 14) + fl(59, 64, 14) : aut ? at(leafD, 20, 24, .5, -.3) + at(leafD, 59, 66, .5, .5) : spr ? bloomAt(20, 22, .85) + bloomAt(59, 64, .85) : 'M20 34c-5-8-6-18-1-27 5 9 6 19 1 27ZM19 34c-7-4-12-12-12-22 7 6 11 14 12 22ZM21 34c7-4 12-12 12-22-7 6-11 14-12 22ZM59 76c-5-8-6-18-1-27 5 9 6 19 1 27ZM58 76c-7-4-12-12-12-22 7 6 11 14 12 22ZM60 76c7-4 12-12 12-22-7 6-11 14-12 22Z',
    patFill: win ? 'none' : '#FFFDF3', patStroke: win ? '#FFFFFF' : 'none',
    W: W0, H, r: ios ? 18 : an ? 28 : 10, rs: ios ? 14 : an ? 22 : 8,
    top, topOn: 74, h1Top: top + 56, sceneH, statusH, meadowY, gardenH, placesH: up + (tgd ? 264 : 232),
    birdTop: Math.min(up + (win ? (tgd ? 238 : an ? 232 : 206) : aut || spr ? (tgd ? 232 : an ? 226 : 196) : tgd ? 236 : an ? 236 : 208), statusH - 150),
    birdX: win ? [232, 196, 160][bird] : aut ? [200, 172, 146][bird] : spr ? [214, 180, 150][bird] : an ? [262, 218, 182][bird] : [244, 204, 168][bird],
    pad: live ? (hasCart ? 138 : 84) + inB : ios ? 108 : an ? (hasCart ? 180 : 112) : (hasCart ? 152 : 98), ctaPad: live ? 14 + inB : ios ? 32 : 26, navPad: live ? 6 + inB : 26, cartML: tg ? 0 : -12, bigW: an ? 400 : 350,
    ios, an, tg, notTg: !tg || !!data.ownBack, navIos: ios && tabs, navAndroid: an && tabs, navTg: tg && tabs, tabs, screen,
    go: { onboard: go('onboard'), chat: go('chat'), home: go('home'), menu: go('menu'), garden: go('garden'), places: go('places'), cart: go('cart'), status: go('status'), news: go('news') }, news,
    swap: () => (api.setLang ? api.setLang(lang === 'kk' ? 'ru' : 'kk') : set({ lang: lang === 'kk' ? 'ru' : 'kk' })),
    headline: left > 0 ? L('Тағы ' + left + ' кофе, жетіншісі сыйлық', 'Ещё ' + left + ' кофе, седьмой в подарок') : L('Келесі кофе сізге сыйлық', 'Следующий кофе в подарок'),
    leftLine: left > 0 ? S(L('Сыйлыққа дейін ' + left + ' қызғалдақ қалды', 'До подарка ещё тюльпанов: ' + left), L('Сыйлыққа дейін ' + left + ' жұлдыз қалды', 'До подарка ещё звёзд: ' + left), L('Сыйлыққа дейін ' + left + ' алма қалды', 'До подарка ещё яблок: ' + left), L('Сыйлыққа дейін ' + left + ' гүл қалды', 'До подарка ещё цветков: ' + left)) : S(L('Гүлзар толды, кофе бізден', 'Цветник полон, кофе за наш счёт'), L('Алты жұлдыз жанды, кофе бізден', 'Шесть звёзд горят, кофе за наш счёт'), L('Алты алма пісті, кофе бізден', 'Шесть яблок созрели, кофе за наш счёт'), L('Алты гүл ашылды, кофе бізден', 'Шесть цветков раскрылись, кофе за наш счёт')),
    live, usual, shop, giftReady, useGift: gift, flipGift: () => set({ useGift: !gift }), stopped: cart.some((l) => l.stop),
    promo: !live || DATA.some((d) => d.id === PROMO[se] && !d.stop), openPromo: () => { const d = DATA.find((x) => x.id === PROMO[se]); return live ? set({ item: d.id, size: first(d), decaf: false, addons: [], qty: 1, screen: 'product' }) : set({ cat: 'coffee', screen: 'menu' }); },
    promoSub: live && DATA.some((d) => d.id === PROMO[se]) ? range(by(PROMO[se]).v) : t.flowerSub,
    tulips, cats, items, p, cart, branch, places, nav, count, hasCart, gift, qty, decaf, horn: 'M0 0V-26C0-50-36-54-38-28C-39-10-17-9-17-23M0-26C0-50 36-54 38-28C39-10 17-9 17-23',
    patId: 'tp' + pf + se, emptyCart: !count,
    sw: { bg: decaf ? '#1F7A3C' : '#8A9A78', x: decaf ? 26 : 4 }, flipDecaf: () => set({ decaf: !decaf }),
    inc: () => set({ qty: qty + 1 }), dec: () => set({ qty: Math.max(1, qty - 1) }),
    add: () => set({ cart: put(raw, { id: cur.id, size, decaf, addons: picked, n: qty }), screen: 'menu', qty: 1, addons: [] }), addLabel: L('Қосу', 'Добавить') + ' · ' + money(unit.price * qty),
    addUsual: () => set({ cart: usualRaw.reduce(put, raw) }),
    times: seg([L('Қазір', 'Сейчас'), L('15 мин кейін', 'Через 15 мин'), L('30 мин кейін', 'Через 30 мин')], 'when'),
    pays: seg(ios ? ['Kaspi', 'Apple Pay'] : an ? ['Kaspi', 'Google Pay'] : ['Kaspi', L('Банк картасы', 'Банковская карта')], 'payBy'),
    giftSum: money(giftPrice), payLabel: (live ? L('Тапсырыс беру', 'Заказать') : L('Төлеу', 'Оплатить')) + ' · ' + money(total), pay, cartSum: money(sub), tgCart: L('Себетті көру', 'Открыть корзину') + ' · ' + money(sub),
    orderNo: st.orderNo || 214,
    stepTitle: st.statusTitle || [L('Тапсырыс қабылданды', 'Заказ принят'), L('Кофеңіз дайындалып жатыр', 'Готовим ваш кофе'), kitty ? L('Дайын, мысық сізді күтіп отыр', 'Готово, кот уже ждёт вас') : L('Дайын, келіп алыңыз', 'Готово, забирайте')][step],
    steps: stepNames.map((s, i) => ({ label: s, bar: i <= step ? S('#F5C433', '#BE2F26', '#F5C433', '#17798C') : S('#3C7A50', '#BFD5DB', '#3C7A50', '#C9DFBE'), fg: i <= step ? S(W, INK, W, INK) : S('#C4D6B4', '#4A6350', '#C4D6B4', '#4A6350') })),
    tgBack: tabs ? go('chat') : go(['status', 'news'].includes(screen) ? 'home' : 'menu'), tgLabel: tabs ? L('Жабу', 'Закрыть') : L('Артқа', 'Назад'), tgIcon: tabs ? 'M1.5 1.5l9 9M10.5 1.5l-9 9' : 'M8 1.5 3 6l5 4.5',
    backIcon: an ? 'M19 11H4M10 4.5 3.5 11l6.5 6.5' : 'M13.5 4 6.5 11l7 7',
    qr: QR, qrBox: '0 0 21 21',
    chat: {
      bg: S('#BFD07A', '#0F4D38', '#F0B849', '#BFE3E2'), patOp: win ? .28 : .6, bubble: se === 'summer' ? '#FFFDF3' : '#FFFFFF',
      btn: S(DP, '#BE2F26', '#8A2F27', '#17798C'), menuBtn: se === 'summer' ? '#2548A8' : DP
    }
  };
}
