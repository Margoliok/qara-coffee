// Экраны приложения Qara Coffee. Разметка перенесена из макета 1:1.
import { html, useEffect, useRef } from './vendor/preact-htm.js';

const F = "'Golos Text', sans-serif";
const SERIF = 'Piazzolla, Georgia, serif';

export const Flakes = ({ v }) => v.flakes.map((k, i) => html`<span key=${'f' + i} aria-hidden="true" class="flake" style=${`left:${k.x};width:${k.s}px;height:${k.h}px;border-radius:${k.r};background:${k.c};animation:qaraSnow ${k.t} linear ${k.d} infinite`}></span>`);

const Meow = ({ v }) => v.meow ? html`<span class="meow">Мияу!</span>` : null;

export const Cat = ({ v, pos }) => html`<button type="button" onClick=${v.petCat} aria-label=${v.t.petCat} class="cat" style=${`left:${pos.x}px;top:${pos.y}px;width:${pos.w}px`}><img src=${v.im.cat} alt="" style="width:100%;display:block" /><${Meow} v=${v} /></button>`;

const Back = ({ v, onClick, round }) => html`<button type="button" onClick=${onClick} aria-label=${v.t.back} style=${round ? `position:absolute;left:12px;top:${v.top}px;width:48px;height:48px;border:0;border-radius:24px;background:${v.th.paper};display:grid;place-items:center;cursor:pointer` : 'width:44px;height:44px;border:0;background:none;display:grid;place-items:center;cursor:pointer;flex:none'}><svg aria-hidden="true" width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="#10301B" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d=${v.backIcon} /></svg></button>`;

const Qr = ({ v, size, label }) => html`<svg role="img" aria-label=${label} width=${size} height=${size} viewBox=${v.qrBox} shape-rendering="crispEdges" style="flex:none"><path d=${v.qr} fill="#10301B" /></svg>`;

// ───────── Онбординг ─────────
function Onboard({ v, st, set }) {
  return html`<div class="scr">
    <img src=${v.im.on} alt=${v.t.horseAlt} style="position:absolute;left:0;top:0;width:100%;height:auto;display:block" />
    <${Flakes} v=${v} />
    <div style=${`position:absolute;left:24px;right:24px;top:${v.topOn}px;display:flex;flex-direction:column;gap:10px`}>
      <h1 style=${`margin:0;font-family:${SERIF};font-weight:800;font-size:54px;line-height:.94;letter-spacing:-.02em;color:${v.th.on}`}>Dream big,<br />drink Qara</h1>
      <p style=${`margin:0;max-width:${v.subW}px;font-size:17px;line-height:1.35;font-weight:500;color:${v.th.onInk}`}>${v.t.onSub}</p>
    </div>
    <form onSubmit=${(e) => { e.preventDefault(); v.go.home(); }} style=${`position:absolute;left:0;right:0;bottom:0;background:${v.th.paper}`}>
      <svg aria-hidden="true" width="100%" height="14" style="display:block"><defs><pattern id="bq1" width="20" height="14" patternUnits="userSpaceOnUse"><rect width="20" height="14" fill="#D93A2B" /><path d="M0 11 L5 3 L10 11 L15 3 L20 11" fill="none" stroke="#F5C433" stroke-width="2.4" /></pattern></defs><rect width="100%" height="14" fill="url(#bq1)" /></svg>
      <div style="padding:18px 24px 30px;display:flex;flex-direction:column;gap:12px">
        <label for="qphone" style="font-size:14px;font-weight:600">${v.t.phone}</label>
        <input id="qphone" type="tel" inputmode="tel" autocomplete="tel" placeholder="+7 7__ ___ __ __" value=${st.phone} onInput=${(e) => set({ phone: maskPhone(e.target.value) })} style=${`box-sizing:border-box;width:100%;height:54px;border:2px solid #0C4A24;border-radius:${v.r}px;background:#FFFFFF;padding:0 18px;font:600 19px ${F};color:#10301B;outline-offset:2px`} />
        <button type="submit" class="press" style=${`height:56px;border:0;border-radius:${v.r}px;background:#0C4A24;color:#FFFDF3;font:600 18px ${F};cursor:pointer`}>${v.t.code}</button>
        <div style="display:flex;justify-content:space-between;align-items:center">
          <button type="button" onClick=${v.go.home} style=${`height:44px;padding:0;border:0;background:none;font:500 16px ${F};color:#0C4A24;cursor:pointer`}>${v.t.later}</button>
          <button type="button" onClick=${v.swap} style=${`height:44px;padding:0;border:0;background:none;font:600 16px ${F};color:#0C4A24;cursor:pointer`}>${v.t.other}</button>
        </div>
      </div>
    </form>
  </div>`;
}

export function maskPhone(val) {
  let d = String(val).replace(/\D/g, '');
  if (d.startsWith('8')) d = '7' + d.slice(1);
  if (!d.startsWith('7')) d = '7' + d;
  d = d.slice(0, 11);
  const r = d.slice(1);
  let out = '+7';
  if (r.length) out += ' ' + r.slice(0, 3);
  if (r.length > 3) out += ' ' + r.slice(3, 6);
  if (r.length > 6) out += ' ' + r.slice(6, 8);
  if (r.length > 8) out += ' ' + r.slice(8, 10);
  return val.trim() === '' ? '' : out;
}

// ───────── Главная ─────────
function Home({ v }) {
  return html`<div class="scr scroll">
    <div style=${`position:relative;height:${v.sceneH}px;overflow:hidden;background:${v.th.ground}`}>
      <img src=${v.im.home} alt="" style=${`position:absolute;left:0;bottom:${v.homeY}px;width:100%;display:block`} />
      <${Flakes} v=${v} />
      <div style=${`position:absolute;left:20px;right:12px;top:${v.top}px;display:flex;justify-content:space-between;align-items:center;gap:8px`}>
        <button type="button" onClick=${v.go.places} style=${`height:44px;border:0;background:none;padding:0;display:flex;align-items:center;gap:7px;font:600 16px ${F};color:${v.th.onInk};cursor:pointer`}>
          ${v.noKitty ? html`<svg aria-hidden="true" width="18" height="22" viewBox="0 0 18 22" fill="none" stroke=${v.th.onInk} stroke-width="2.2"><path d="M9 20.5C3.5 14.5 1.5 11.5 1.5 8.5a7.5 7.5 0 0 1 15 0c0 3-2 6-7.5 12Z" /><circle cx="9" cy="8.5" r="2.4" /></svg>` : html`<img src="assets/img/b2ce0ce51f0e88ebf85674ffca80390a.webp" alt="" style="width:32px;display:block" />`}
          ${v.branch.short}
          <svg aria-hidden="true" width="12" height="8" viewBox="0 0 12 8" fill="none" stroke=${v.th.onInk} stroke-width="2.2"><path d="M1.5 1.5 6 6l4.5-4.5" /></svg>
        </button>
        <button type="button" onClick=${v.swap} aria-label="Тіл / Язык" style=${`min-width:44px;height:44px;border:0;background:none;font:700 15px ${F};color:${v.th.onInk};cursor:pointer`}>${v.t.otherShort}</button>
      </div>
      <h1 style=${`position:absolute;left:20px;top:${v.h1Top}px;width:320px;margin:0;font-family:${SERIF};font-weight:800;font-size:37px;line-height:.98;letter-spacing:-.015em;color:${v.th.on};text-wrap:balance`}>${v.headline}</h1>
      ${v.summer && html`<button type="button" onClick=${v.go.garden} aria-label=${v.t.garden} style="position:absolute;left:10px;right:10px;bottom:12px;border:0;background:none;padding:0;display:grid;grid-template-columns:repeat(7,minmax(0,1fr));align-items:end;cursor:pointer">
        ${v.tulips.map((f, i) => html`<img key=${'t' + i} src=${f.img} alt="" class="grow" style=${`width:100%;display:block;transform-origin:50% 93%;animation-delay:${f.delay}`} />`)}
      </button>`}
      ${v.snow && html`<button type="button" onClick=${v.go.garden} aria-label=${v.t.garden} style=${`position:absolute;left:0;width:100%;top:${v.starTop}px;height:150px;border:0;background:none;padding:0;cursor:pointer`}>
        ${v.deco.on && html`<img src=${v.deco.img} alt="" style="position:absolute;left:0;top:0;width:100%;display:block" />`}
        <svg aria-hidden="true" viewBox="0 0 390 150" preserveAspectRatio="none" width="100%" height="100%" style="position:absolute;inset:0" fill="none" stroke-linecap="round"><path d=${v.skyLine} stroke="#7FB3A0" stroke-width="2" stroke-dasharray="1 7" /><path d=${v.skyLit} stroke="#F5C433" stroke-width="2.4" /></svg>
        ${v.stars.map((f, i) => html`<img key=${'s' + i} src=${f.img} alt="" style=${`position:absolute;left:${f.x};top:${f.y}px;width:${f.w}px;margin:${f.mt}px 0 0 ${f.m}px`} />`)}
      </button>`}
      ${v.kitty && html`<${Cat} v=${v} pos=${v.catHome} />`}
    </div>
    ${v.live && v.homeExtra}
    ${v.usual && html`<div style=${`background:${v.th.strip};padding:14px 14px 14px 10px;display:flex;align-items:center;gap:6px`}>
      <div style="position:relative;width:132px;height:92px;flex:none">${v.usual.imgs[1] && html`<img src=${v.usual.imgs[1]} alt="" style="position:absolute;left:46px;top:-6px;width:92px" />`}<img src=${v.usual.imgs[0]} alt="" style=${`position:absolute;left:${v.usual.imgs[1] ? -4 : 18}px;top:4px;width:92px`} /></div>
      <div style="flex:1;min-width:0"><div style="font-size:14px;font-weight:500">${v.t.usual}</div><div style="font-size:16px;font-weight:600;line-height:1.2;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden">${v.usual.what}</div></div>
      <button type="button" class="press" onClick=${v.addUsual} style=${`flex:none;height:48px;padding:0 16px;border:0;border-radius:${v.rs}px;background:#10301B;color:#FFFDF3;font:600 16px ${F};white-space:nowrap;cursor:pointer`}>${v.usual.sum}</button>
    </div>`}
    ${v.news.length > 0 && html`<section aria-label=${v.t.news} style=${`background:${v.th.paper}`}>
      <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 20px 8px"><h2 style=${`margin:0;font-family:${SERIF};font-weight:800;font-size:26px;line-height:1.1;color:#0C3A1D`}>${v.t.news}</h2><button type="button" onClick=${v.go.news} style=${`min-width:44px;height:44px;padding:0;border:0;background:none;text-align:right;font:600 16px ${F};color:#0C4A24;cursor:pointer`}>${v.t.allNews}</button></div>
      <div class="hscroll" style="display:flex;overflow-x:auto">
        ${v.news.slice(0, 5).map((n) => html`<button type="button" key=${n.id} onClick=${n.tap} style=${`position:relative;flex:none;width:${v.news.length > 1 ? 252 : v.W}px;height:152px;border:0;padding:0;overflow:hidden;background:${n.bg};color:${n.fg};cursor:pointer`}><img src=${n.img} alt="" style="position:absolute;right:6px;bottom:4px;width:104px;height:104px;object-fit:contain;object-position:right bottom" /><span style=${`position:absolute;left:16px;top:14px;width:170px;text-align:left;font-family:${SERIF};font-weight:800;font-size:22px;line-height:1.02`}>${n.title}</span></button>`)}
      </div>
    </section>`}
    ${v.promo && html`<button type="button" onClick=${v.openPromo} style=${`position:relative;box-sizing:border-box;display:block;width:100%;height:178px;border:0;padding:20px;overflow:hidden;background:${v.th.banner};color:#FFFDF3;text-align:left;font-family:${F};cursor:pointer`}>
      <img src=${v.im.promo} alt="" style="position:absolute;right:-22px;top:-8px;width:216px" />
      <span style="position:absolute;left:20px;top:20px;width:190px;display:flex;flex-direction:column;gap:6px"><span style="font-size:14px;font-weight:600;color:#F9DB72">${v.t.winter}</span><span style=${`font-family:${SERIF};font-weight:800;font-size:33px;line-height:.95`}>${v.t.flower}</span><span style="font-size:15px;line-height:1.3;width:165px">${v.promoSub}</span></span>
    </button>`}
    <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr))">
      ${v.cats.map((c) => html`<button type="button" key=${c.id} onClick=${c.open} style=${`position:relative;height:158px;border:0;padding:0;overflow:hidden;background:${c.bg};color:${c.fg};cursor:pointer`}><span style=${`position:absolute;left:16px;top:14px;right:10px;text-align:left;font-family:${SERIF};font-weight:800;font-size:22px;line-height:1`}>${c.name}</span><img src=${c.img} alt="" style="position:absolute;right:-8px;bottom:-14px;width:124px" /></button>`)}
    </div>
    <div style=${`height:${v.pad}px;background:#0C4A24`}></div>
  </div>`;
}

// ───────── Меню ─────────
function Menu({ v }) {
  return html`<div class="scr col">
    <div style=${`flex:none;background:${v.th.paper};padding-top:${v.top}px`}>
      <div style="padding:0 20px"><h1 style=${`margin:0;font-family:${SERIF};font-weight:800;font-size:38px;line-height:1.1;letter-spacing:-.015em;color:#0C3A1D`}>${v.t.menu}</h1></div>
      <div class="hscroll" style="display:flex;gap:22px;overflow-x:auto;padding:0 20px">
        ${v.cats.map((c) => html`<button type="button" key=${c.id} onClick=${c.open} aria-pressed=${String(c.on)} style=${`flex:none;height:46px;padding:0;border:0;border-bottom:4px solid ${c.line};background:none;color:${c.tab};font:600 16px ${F};white-space:nowrap;cursor:pointer`}>${c.name}</button>`)}
      </div>
    </div>
    <div class="scroll" style="flex:1;min-height:0;background:#0C4A24" key=${'menu-' + v.cats.find((c) => c.on)?.id}>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr))">
        ${v.items.map((i) => html`<button type="button" key=${i.id} onClick=${i.open} style=${`${i.stop ? 'opacity:.55;' : ''}position:relative;height:206px;border:0;padding:0;overflow:hidden;background:${i.bg};color:${i.fg};text-align:left;font-family:${F};cursor:pointer`}>
          <svg aria-hidden="true" width="46" height="46" viewBox="-50 -80 100 80" style="position:absolute;right:6px;top:6px;opacity:.5"><path d=${v.horn} fill="none" stroke=${i.orn} stroke-width="8" stroke-linecap="round" /></svg>
          <img src=${i.img} alt="" style="position:absolute;left:50%;top:4px;width:138px;margin-left:-69px" />
          <span style="position:absolute;left:14px;right:12px;bottom:12px;display:flex;flex-direction:column;gap:2px"><span style="font-size:16px;font-weight:600;line-height:1.15">${i.name}</span><span style="font-size:15px">${i.old && html`<s style="opacity:.75;margin-right:6px">${i.old}</s>`}${i.price}</span></span>
          ${i.tag && html`<span style="position:absolute;left:10px;top:10px;padding:3px 9px 4px;border-radius:12px;background:#FFFDF3;color:#B3291E;font-size:14px;font-weight:700;line-height:1.2">${i.tag}</span>`}
        </button>`)}
      </div>
      <div style=${`height:${v.pad}px`}></div>
    </div>
  </div>`;
}

// ───────── Товар ─────────
const Scrolled = ({ on, children }) => (on ? html`<div class="scroll" style="flex:0 1 auto;min-height:0;margin:0 -20px;padding:0 20px;display:flex;flex-direction:column;gap:12px">${children}</div>` : children);

function Product({ v }) {
  const p = v.p, more = p.addons.length > 0;
  // С добавками нижняя часть выше: фото сжимается, а на маленьком экране прокручивается всё, кроме кнопки
  return html`<div class="scr col">
    <div style=${`position:relative;flex:${more ? `1 0 ${v.top + 150}px` : '1'};min-height:0;background:${p.bg};overflow:hidden`}>
      <svg aria-hidden="true" width="100%" height="100%" style="position:absolute;inset:0;opacity:.55"><defs><pattern id=${v.patId} width="78" height="84" patternUnits="userSpaceOnUse"><path d=${v.patD} fill=${v.patFill} stroke=${v.patStroke} stroke-width="2" stroke-linecap="round" /></pattern></defs><rect width="100%" height="100%" fill=${`url(#${v.patId})`} /></svg>
      <img src=${p.img} alt=${p.name} class="hero" style=${`position:absolute;left:50%;bottom:-6px;${more ? `width:auto;max-width:${v.bigW}px;height:min(${v.bigW}px, 100% - ${v.top - 24}px)` : `width:${v.bigW}px`};transform:translateX(-50%)`} />
      ${v.notTg && html`<${Back} v=${v} onClick=${v.go.menu} round />`}
    </div>
    <div style=${`flex:${more ? '0 1 auto;min-height:0' : 'none'};background:${v.th.paper};padding:18px 20px 0;display:flex;flex-direction:column;gap:${more ? 12 : 16}px`}>
      <${Scrolled} on=${more}>
      <div>
        <h1 style=${`margin:0;font-family:${SERIF};font-weight:800;font-size:36px;line-height:1;letter-spacing:-.015em;color:#0C3A1D`}>${p.name}</h1>
        ${p.isCoffee && html`<div style="display:flex;align-items:center;gap:6px;margin-top:6px;font-size:15px;font-weight:500"><img src=${v.im.mini} alt="" style=${`width:${v.miniW}px;margin:-6px 0`} />${v.t.plusTulip}</div>`}
        ${p.offer && html`<div style="margin-top:6px;font-size:15px;font-weight:600;color:#B3291E">${p.offer}${p.old && html`<s style="font-weight:400;color:#3E5A45;margin:0 6px 0 10px">${p.old}</s><span style="color:#10301B">${p.now}</span>`}</div>`}
      </div>
      ${p.hasSizes && html`<div style="display:flex;gap:8px">${p.sizes.map((s) => html`<button type="button" key=${s.k} onClick=${s.pick} aria-pressed=${String(s.on)} style=${`flex:1;height:62px;border:2px solid #0C4A24;border-radius:${v.rs}px;background:${s.bg};color:${s.fg};font-family:${F};cursor:pointer;transition:background .15s`}><span style="display:block;font-size:17px;font-weight:600;line-height:1.2">${s.label}</span><span style="display:block;font-size:14px">${s.price}</span></button>`)}</div>`}
      ${p.canDecaf && html`<button type="button" onClick=${v.flipDecaf} role="switch" aria-checked=${String(v.decaf)} style=${`height:44px;border:0;background:none;padding:0;display:flex;align-items:center;justify-content:space-between;font:500 17px ${F};color:#10301B;cursor:pointer`}>${v.t.decaf}<span style=${`position:relative;width:54px;height:32px;border-radius:16px;background:${v.sw.bg};transition:background .18s`}><span style=${`position:absolute;top:4px;left:${v.sw.x}px;width:24px;height:24px;border-radius:12px;background:#FFFDF3;transition:left .18s`}></span></span></button>`}
      ${p.addons.map((g) => html`<div key=${g.grp} role="group" aria-label=${g.title}><div style="font-size:15px;font-weight:600;margin-bottom:6px">${g.title}</div>
        <div class="hscroll" style="display:flex;gap:8px;overflow-x:auto;margin:0 -20px;padding:0 20px">${g.list.map((a) => html`<button type="button" key=${a.id} onClick=${a.flip} aria-pressed=${String(a.on)} style=${`flex:none;height:46px;padding:0 14px;border:2px solid #0C4A24;border-radius:${v.rs}px;background:${a.bg};color:${a.fg};font:600 15px ${F};white-space:nowrap;cursor:pointer;transition:background .15s`}>${a.name} <span style="font-weight:400">${a.price}</span></button>`)}</div></div>`)}
      </${Scrolled}>
      <div style=${`flex:none;display:flex;gap:10px;padding-bottom:${v.ctaPad}px`}>
        <div style=${`flex:none;height:56px;display:flex;align-items:center;border-radius:${v.r}px;background:${v.th.soft}`}>
          <button type="button" onClick=${v.dec} aria-label="−1" style=${`width:44px;height:56px;border:0;background:none;font:600 24px ${F};color:#10301B;cursor:pointer`}>−</button>
          <span style="min-width:18px;text-align:center;font-weight:600;font-size:18px" aria-live="polite">${v.qty}</span>
          <button type="button" onClick=${v.inc} aria-label="+1" style=${`width:44px;height:56px;border:0;background:none;font:600 24px ${F};color:#10301B;cursor:pointer`}>+</button>
        </div>
        <button type="button" class="press" onClick=${v.add} disabled=${p.stop} style=${`flex:1;height:56px;border:0;border-radius:${v.r}px;background:${p.stop ? '#8A9A78' : '#0C4A24'};color:#FFFDF3;font:600 17px ${F};white-space:nowrap;cursor:pointer`}>${p.stop ? v.t.noStock : v.addLabel}</button>
      </div>
    </div>
  </div>`;
}

// ───────── Корзина ─────────
function Cart({ v }) {
  return html`<div class="scr col">
    <div class="scroll" style=${`flex:1;min-height:0;padding:${v.top}px 20px 16px`}>
      <div style=${`display:flex;align-items:center;gap:6px;margin-left:${v.cartML}px`}>
        ${v.notTg && html`<${Back} v=${v} onClick=${v.go.menu} />`}
        <h1 style=${`margin:0;font-family:${SERIF};font-weight:800;font-size:36px;line-height:1.1;letter-spacing:-.015em;color:#0C3A1D`}>${v.t.order}</h1>
      </div>
      ${v.cart.map((l) => html`<div key=${l.key} style=${`display:flex;align-items:center;gap:12px;padding:10px 0;border-bottom:1.5px solid ${v.th.line}`}>
        <div style=${`flex:none;width:70px;height:70px;background:${l.bg};display:grid;place-items:center`}><img src=${l.img} alt="" style="width:66px" /></div>
        <div style="flex:1;min-width:0"><div style="font-weight:600;line-height:1.2">${l.name}</div><div style="font-size:14px;color:#3E5A45">${l.opt}</div>${l.stop && html`<div style="font-size:14px;font-weight:600;color:#B3291E">${l.stopText}</div>`}<div style="font-weight:600;margin-top:2px">${l.old && html`<s style="font-weight:400;color:#3E5A45;margin-right:8px">${l.old}</s>`}${l.sum}</div></div>
        <div style="flex:none;display:flex;align-items:center">
          <button type="button" onClick=${l.dec} aria-label="−1" style=${`width:44px;height:44px;border:0;background:none;font:600 22px ${F};color:#10301B;cursor:pointer`}>−</button>
          <span style="min-width:14px;text-align:center;font-weight:600">${l.n}</span>
          <button type="button" onClick=${l.inc} aria-label="+1" style=${`width:44px;height:44px;border:0;background:none;font:600 22px ${F};color:#10301B;cursor:pointer`}>+</button>
        </div>
      </div>`)}
      ${v.emptyCart && html`<div style="display:flex;flex-direction:column;align-items:flex-start;gap:10px;padding:20px 0"><img src=${v.im.horse} alt="" style="width:190px" /><div style="font-size:17px;font-weight:500">${v.t.empty}</div><button type="button" onClick=${v.go.menu} style=${`height:48px;padding:0 20px;border:0;border-radius:${v.rs}px;background:#0C4A24;color:#FFFDF3;font:600 16px ${F};cursor:pointer`}>${v.t.toMenu}</button></div>`}
      <h2 style="margin:18px 0 8px;font-size:15px;font-weight:600">${v.t.pickup}</h2>
      <button type="button" onClick=${v.go.places} style=${`width:100%;min-height:52px;border:0;border-radius:${v.rs}px;background:${v.th.soft};padding:8px 14px 8px 8px;display:flex;align-items:center;gap:10px;font:600 16px ${F};color:#10301B;text-align:left;cursor:pointer`}><img src=${v.branchImg} alt="" style=${`width:${v.branchW}px`} /><span style="flex:1">${v.branch.name}</span><svg aria-hidden="true" width="9" height="15" viewBox="0 0 9 15" fill="none" stroke="#10301B" stroke-width="2.4"><path d="m1.5 1.5 6 6-6 6" /></svg></button>
      <div style="display:flex;gap:8px;margin-top:8px">${v.times.map((x, i) => html`<button type="button" key=${'w' + i} onClick=${x.pick} aria-pressed=${String(x.on)} style=${`flex:1;height:46px;border:2px solid #0C4A24;border-radius:${v.rs}px;background:${x.bg};color:${x.fg};font:600 15px ${F};cursor:pointer`}>${x.label}</button>`)}</div>
      <h2 style="margin:18px 0 0;font-size:15px;font-weight:600">${v.t.payBy}</h2>
      ${v.live ? html`<div style="padding:8px 0 4px;font-size:17px;font-weight:500">${v.t.payOnPickup}</div>` : v.pays.map((x, i) => html`<button type="button" key=${'p' + i} onClick=${x.pick} aria-pressed=${String(x.on)} style=${`width:100%;height:50px;border:0;border-bottom:1.5px solid ${v.th.line};background:none;padding:0;display:flex;align-items:center;gap:12px;font:500 17px ${F};color:#10301B;cursor:pointer`}><span style=${`box-sizing:border-box;width:24px;height:24px;border-radius:12px;border:${x.ring} solid #0C4A24;background:#FFFDF3;flex:none`}></span>${x.label}</button>`)}
    </div>
    <div style=${`flex:none;padding:12px 20px ${v.ctaPad}px;background:${v.th.paper}`}>
      ${v.giftReady && html`<button type="button" role="switch" aria-checked=${String(v.gift)} aria-label=${v.t.useGift} onClick=${v.flipGift} style=${`width:100%;min-height:44px;padding:0;border:0;background:none;display:flex;align-items:center;gap:10px;font:600 16px ${F};margin-bottom:6px;color:#B3291E;cursor:pointer`}><span style="flex:1;text-align:left">${v.t.gift}</span><span style=${v.gift ? '' : 'text-decoration:line-through;opacity:.6'}>−${v.giftSum}</span><span style=${`position:relative;flex:none;width:46px;height:28px;border-radius:14px;background:${v.gift ? '#1F7A3C' : '#8A9A78'}`}><span style=${`position:absolute;top:4px;left:${v.gift ? 22 : 4}px;width:20px;height:20px;border-radius:10px;background:#FFFDF3;transition:left .18s`}></span></span></button>`}
      ${v.notice && html`<div role="alert" style="margin-bottom:10px;font-weight:600;line-height:1.3;color:#B3291E">${v.notice}</div>`}
      <button type="button" class="press" onClick=${v.pay} disabled=${!!v.payOff} style=${`width:100%;height:58px;border:0;border-radius:${v.r}px;background:${v.payOff ? '#8A9A78' : '#0C4A24'};color:#FFFDF3;font:600 18px ${F};cursor:pointer`}>${v.emptyCart ? v.t.toMenu : v.payLabel}</button>
    </div>
  </div>`;
}

// ───────── Статус заказа ─────────
function Status({ v }) {
  return html`<div class="scr col" style=${`background:${v.th.gBg};color:${v.th.gInk}`}>
    <div style=${`position:relative;flex:none;height:${v.statusH}px;overflow:hidden`}>
      <img src=${v.im.status} alt="" style="position:absolute;left:0;bottom:0;width:100%;display:block" />
      <${Flakes} v=${v} />
      <div style=${`position:absolute;left:20px;right:20px;top:${v.top}px;color:#0C3A1D`}>
        <div style="font-size:16px;font-weight:600;color:#7A1F16">№ ${v.orderNo}</div>
        <h1 aria-live="polite" style=${`margin:4px 0 0;width:270px;font-family:${SERIF};font-weight:800;font-size:38px;line-height:.98;letter-spacing:-.015em;text-wrap:balance`}>${v.stepTitle}</h1>
      </div>
      ${v.kitty && html`<${Cat} v=${v} pos=${v.catStatus} />`}
      <div style=${`position:absolute;top:${v.birdTop}px;left:${v.birdX}px;width:${v.birdW}px;transition:left 1.6s ease-in-out`}>
        <img src=${v.im.bird} alt="" class="float" style="width:100%;display:block" />
        ${v.summer && html`<svg aria-hidden="true" width="4" height="26" style="position:absolute;left:6px;top:50px"><path d="M2 0v26" stroke="#17251A" stroke-width="2" /></svg><img src="assets/img/76d1781654e917d5980c4cb2c71cce5b.webp" alt="" style="position:absolute;left:-32px;top:62px;width:80px" />`}
      </div>
    </div>
    <div class="scroll" style="flex:1;min-height:0;padding:14px 20px 0;display:flex;flex-direction:column;gap:16px;overflow-y:auto">
      ${!v.hideSteps && html`<div style="display:flex;gap:8px">${v.steps.map((s, i) => html`<div key=${'st' + i} style=${`flex:1;display:flex;flex-direction:column;gap:6px;font-size:14px;font-weight:600;color:${s.fg}`}><span style=${`height:8px;border-radius:4px;background:${s.bar};transition:background .4s`}></span>${s.label}</div>`)}</div>`}
      ${v.live ? v.statusCard : html`<div style=${`display:flex;gap:16px;align-items:center;background:${v.th.card};color:#10301B;border-radius:${v.rs}px;padding:14px`}><${Qr} v=${v} size="116" label=${'QR ' + v.orderNo} /><div style="display:flex;flex-direction:column;gap:6px"><div style="font-weight:600;line-height:1.25">${v.t.showCode}</div><div style="font-size:15px;line-height:1.3">${v.branch.name}</div></div></div>`}
    </div>
    <div style=${`flex:none;padding:12px 20px ${v.ctaPad}px`}><button type="button" class="press" onClick=${v.go.garden} style=${`width:100%;height:58px;border:0;border-radius:${v.r}px;background:#F5C433;color:#10301B;font:600 18px ${F};cursor:pointer`}>${v.t.seeGarden}</button></div>
  </div>`;
}

// ───────── Цветник / программа лояльности ─────────
function Garden({ v }) {
  return html`<div class="scr scroll" style=${`background:${v.th.gBg};color:${v.th.gInk}`}>
    <div style=${`position:relative;height:${v.gardenH}px;overflow:hidden`}>
      <img src=${v.im.sky} alt="" style=${`position:absolute;left:0;bottom:${v.meadowY}px;width:100%;display:block`} />
      <${Flakes} v=${v} />
      <h1 style=${`position:absolute;left:20px;top:${v.top}px;width:340px;margin:0;font-family:${SERIF};font-weight:800;font-size:42px;line-height:.96;letter-spacing:-.015em;color:${v.th.on}`}>${v.t.seven}</h1>
      ${v.kitty && html`<${Cat} v=${v} pos=${v.catGarden} />`}
      ${v.summer && v.tulips.map((f, i) => html`<img key=${'g' + i} src=${f.img} alt="" class="grow" style=${`position:absolute;left:${f.x};bottom:${f.y}px;width:${f.w}px;transform-origin:50% 93%;animation-delay:${f.delay}`} />`)}
      ${v.snow && html`<div style=${`position:absolute;left:0;width:100%;top:${v.bigTop}px;height:270px`}>
        <svg aria-hidden="true" viewBox="0 0 390 270" preserveAspectRatio="none" width="100%" height="100%" style="position:absolute;inset:0" fill="none" stroke-linecap="round"><path d=${v.bigLine} stroke="#7FB3A0" stroke-width="2" stroke-dasharray="1 7" /><path d=${v.bigLit} stroke="#F5C433" stroke-width="2.4" /></svg>
        ${v.bigStars.map((f, i) => html`<img key=${'b' + i} src=${f.img} alt="" style=${`position:absolute;left:${f.x};top:${f.y}px;width:${f.w}px;margin:${f.mt}px 0 0 ${f.m}px`} />`)}
      </div>`}
    </div>
    <div style=${`padding:16px 20px ${v.pad}px;display:flex;flex-direction:column;gap:16px`}>
      <div><div style=${`font-family:${SERIF};font-weight:800;font-size:25px;line-height:1.05;color:${v.th.gHi}`}>${v.leftLine}</div><p style="margin:6px 0 0;font-size:16px">${v.t.rule}</p></div>
      ${!v.live && html`<div style=${`display:flex;gap:16px;align-items:center;background:${v.th.card};color:#10301B;border-radius:${v.rs}px;padding:12px 14px`}><${Qr} v=${v} size="84" label="QR" /><div style="font-weight:600;line-height:1.3">${v.t.atDesk}</div></div>`}
    </div>
  </div>`;
}

// ───────── Кофейни ─────────
function Places({ v }) {
  return html`<div class="scr scroll">
    <div style=${`position:relative;height:${v.placesH}px;background:${v.th.place};overflow:hidden`}><h1 style=${`position:absolute;left:20px;top:${v.top}px;margin:0;font-family:${SERIF};font-weight:800;font-size:38px;line-height:1.1;letter-spacing:-.015em;color:#0C3A1D`}>${v.t.places}</h1><img src=${v.im.horse} alt="" style="position:absolute;right:8px;bottom:-12px;width:196px" /></div>
    ${v.places.map((x, i) => html`<div key=${'pl' + i} style=${`display:flex;align-items:center;gap:12px;padding:14px 20px 14px 14px;background:${x.bg}`}>
      <div style=${`position:relative;width:84px;height:${x.h}px;flex:none`}><img src=${v.im.yurt} alt="" style="position:absolute;left:0;bottom:0;width:84px;display:block" />${x.kit && html`<button type="button" onClick=${v.petCat} aria-label=${v.t.petCat} class="cat" style="left:22px;bottom:-8px;width:64px"><img src=${v.im.cat} alt="" style="width:100%;display:block" /><${Meow} v=${v} /></button>`}</div>
      <div style="flex:1;min-width:0"><div style=${`font-family:${SERIF};font-weight:800;font-size:21px;line-height:1.05;color:#0C3A1D`}>${x.name}</div><div style="font-size:14px;margin-top:3px">${x.note}</div></div>
      ${!x.soon && html`<button type="button" onClick=${x.pick} aria-pressed=${String(x.on)} style=${`flex:none;height:44px;padding:0 14px;border:2px solid #0C4A24;border-radius:${v.rs}px;background:${x.bbg};color:${x.bfg};font:600 15px ${F};cursor:pointer`}>${x.act}</button>`}
    </div>`)}
    <div style=${`height:${v.pad}px`}></div>
  </div>`;
}

// ───────── Telegram: чат с ботом ─────────
function Chat({ v, st, set }) {
  const c = v.chat;
  const log = useRef(null);
  useEffect(() => { const el = log.current; if (el && st.msgs.length) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' }); }, [st.msgs.length]);
  const send = (e) => {
    e.preventDefault();
    const text = (st.draft || '').trim();
    if (!text) return;
    set({ msgs: [...st.msgs, { me: true, text }], draft: '' });
    setTimeout(() => set((s) => ({ msgs: [...s.msgs, { me: false, text: v.t.botReply, cta: true }] })), 700);
  };
  return html`<div class="scr col" style=${`background:${c.bg};line-height:1.35`}>
    <svg aria-hidden="true" width="100%" height="100%" style=${`position:absolute;left:0;top:0;opacity:${c.patOp}`}><defs><pattern id=${'tgp' + v.se} width="78" height="84" patternUnits="userSpaceOnUse"><path d=${v.patD} fill=${v.patFill} stroke=${v.patStroke} stroke-width="2" stroke-linecap="round" /></pattern></defs><rect width="100%" height="100%" fill=${`url(#tgp${v.se})`} /></svg>
    <div style=${`position:relative;flex:none;padding:46px 14px 10px;background:${v.th.paper};display:flex;align-items:center;gap:10px`}>
      <button type="button" aria-label=${v.t.back} onClick=${v.go.onboard} style="width:44px;height:44px;border:0;background:none;display:grid;place-items:center;cursor:pointer"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="#10301B" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M13.5 4 6.5 11l7 7" /></svg></button>
      <div style="width:44px;height:44px;border-radius:22px;background:#0C4A24;overflow:hidden;display:grid;place-items:center"><img src=${v.im.cup} alt="" style="width:40px" /></div>
      <div style="display:flex;flex-direction:column"><span style="font-weight:600;line-height:1.2">Qara Coffee</span><span style="font-size:14px;color:#3E5A45">${v.t.bot}</span></div>
    </div>
    <div class="scroll chatlog" ref=${log} style="position:relative;flex:1;min-height:0;padding:16px 12px;display:flex;flex-direction:column;gap:6px">
      <div style="flex:1"></div>
      <div style=${`width:310px;flex:none;border-radius:18px 18px 18px 4px;background:${c.bubble};overflow:hidden`}><div style="position:relative;height:170px;overflow:hidden"><img src=${v.im.on} alt=${v.t.horseAlt} style="position:absolute;left:0;top:-236px;width:310px;display:block" /></div><div style="padding:12px 14px 14px">${v.t.botHello}</div></div>
      <button type="button" class="press tgbtn" onClick=${v.go.home} style=${`background:${c.btn}`}>${v.t.openApp}</button>
      <div style=${`width:310px;flex:none;box-sizing:border-box;margin-top:12px;border-radius:18px 18px 18px 4px;background:${c.bubble};padding:12px 14px 14px`}><div style=${`font-family:${SERIF};font-weight:800;font-size:22px;line-height:1.1;color:#0C3A1D`}>№ ${v.orderNo} ${v.t.ready}</div><div style="margin-top:4px">${v.branch.name}. ${v.t.readyNote}</div></div>
      <button type="button" class="press tgbtn" onClick=${() => set({ screen: 'status', step: 2 })} style=${`background:${c.btn}`}>${v.t.showQr}</button>
      ${st.msgs.map((m, i) => html`<div key=${'m' + i} style=${`max-width:280px;flex:none;box-sizing:border-box;margin-top:8px;padding:10px 14px;border-radius:${m.me ? '18px 18px 4px 18px' : '18px 18px 18px 4px'};background:${m.me ? '#D9F2C4' : c.bubble};align-self:${m.me ? 'flex-end' : 'flex-start'}`}>${m.text}</div>${m.cta ? html`<button type="button" class="press tgbtn" onClick=${v.go.home} style=${`background:${c.btn}`}>${v.t.openApp}</button>` : null}`)}
    </div>
    <form onSubmit=${send} style=${`position:relative;flex:none;padding:8px 12px 30px;background:${v.th.paper};display:flex;gap:8px`}>
      <button type="button" onClick=${v.go.menu} style=${`height:44px;padding:0 16px;border:0;border-radius:22px;background:${c.menuBtn};color:#FFFDF3;font:600 16px ${F};cursor:pointer`}>${v.t.menu}</button>
      <label for="tgmsg" class="sr">${v.t.msg}</label>
      <input id="tgmsg" placeholder=${v.t.msg} autocomplete="off" value=${st.draft} onInput=${(e) => set({ draft: e.target.value })} style=${`flex:1;min-width:0;box-sizing:border-box;height:44px;border:1.5px solid ${v.th.line};border-radius:22px;background:#FFFDF3;padding:0 16px;font:400 16px ${F}`} />
      <button type="submit" aria-label=${v.t.send} style="width:44px;height:44px;flex:none;border:0;border-radius:22px;background:#0C4A24;display:grid;place-items:center;cursor:pointer"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#FFFDF3" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h15M13 5.5 19.5 12 13 18.5" /></svg></button>
    </form>
  </div>`;
}

// ───────── Навигация ─────────
function NavIos({ v }) {
  return html`<div style="position:absolute;left:14px;right:14px;bottom:22px;display:flex;gap:8px">
    <nav style="flex:1;height:64px;box-sizing:border-box;padding:5px;border-radius:32px;background:#10301B;display:flex;box-shadow:0 6px 20px rgba(8,30,15,.35)">
      ${v.nav.map((n) => html`<button type="button" key=${n.id} onClick=${n.go} aria-current=${n.cur} style=${`flex:1;min-width:0;border:0;border-radius:27px;padding:0;background:${n.bg};color:${n.fg};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;font:600 11.5px ${F};cursor:pointer;transition:background .2s`}><svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke=${n.fg} stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d=${n.d} /></svg>${n.label}</button>`)}
    </nav>
    ${v.hasCart && html`<button type="button" class="pop" onClick=${v.go.cart} aria-label=${v.t.cart} style="position:relative;flex:none;width:64px;height:64px;border:0;border-radius:32px;background:#F5C433;display:grid;place-items:center;box-shadow:0 6px 20px rgba(8,30,15,.35);cursor:pointer"><svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#10301B" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h16l-1.5 12h-13ZM8.5 8V7a3.5 3.5 0 0 1 7 0v1" /></svg><span style=${`position:absolute;right:-2px;top:-4px;min-width:24px;height:24px;box-sizing:border-box;padding:0 6px;border-radius:12px;background:#C22F21;color:#FFFDF3;font:700 14px/24px ${F}`}>${v.count}</span></button>`}
  </div>`;
}

function NavAndroid({ v }) {
  return html`${v.hasCart && html`<button type="button" class="pop" onClick=${v.go.cart} style=${`position:absolute;right:16px;bottom:112px;height:56px;padding:0 20px;border:0;border-radius:16px;background:#F5C433;color:#10301B;display:flex;align-items:center;gap:10px;font:600 16px ${F};box-shadow:0 4px 12px rgba(8,30,15,.35);cursor:pointer`}><svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#10301B" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h16l-1.5 12h-13ZM8.5 8V7a3.5 3.5 0 0 1 7 0v1" /></svg>${v.cartSum}</button>`}
  <nav style=${`position:absolute;left:0;right:0;bottom:0;height:96px;box-sizing:border-box;padding:12px 8px 24px;background:${v.th.bar};display:flex`}>
    ${v.nav.map((n) => html`<button type="button" key=${n.id} onClick=${n.go} aria-current=${n.cur} style=${`flex:1;min-width:0;border:0;padding:0;background:none;color:#10301B;display:flex;flex-direction:column;align-items:center;gap:4px;font:600 12px ${F};cursor:pointer`}><span style=${`width:64px;height:32px;border-radius:16px;background:${n.abg};display:grid;place-items:center;transition:background .2s`}><svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke=${n.afg} stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d=${n.d} /></svg></span>${n.label}</button>`)}
  </nav>`;
}

function NavTg({ v }) {
  return html`<div style=${`position:absolute;left:0;right:0;bottom:0;background:${v.th.paper};border-top:1.5px solid ${v.th.line};padding-bottom:${v.navPad}px`}>
    <nav style="height:58px;display:flex">
      ${v.nav.map((n) => html`<button type="button" key=${n.id} onClick=${n.go} aria-current=${n.cur} style=${`flex:1;min-width:0;border:0;padding:0;background:none;color:${n.tfg};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;font:600 12px ${F};cursor:pointer`}><svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke=${n.tfg} stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d=${n.d} /></svg>${n.label}</button>`)}
    </nav>
    ${v.hasCart && html`<div style="padding:4px 12px 0"><button type="button" class="press" onClick=${v.go.cart} style=${`width:100%;height:50px;border:0;border-radius:10px;background:#0C4A24;color:#FFFDF3;font:600 17px ${F};cursor:pointer`}>${v.tgCart}</button></div>`}
  </div>`;
}

function TgTop({ v }) {
  return html`<div style="position:absolute;left:10px;right:10px;top:46px;height:36px;display:flex;justify-content:space-between;align-items:center">
    <button type="button" onClick=${v.tgBack} style=${`position:relative;height:36px;padding:0 14px;border:0;border-radius:18px;background:rgba(16,48,27,.82);color:#FFFDF3;font:600 15px ${F};display:flex;align-items:center;gap:7px;cursor:pointer`}><svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="#FFFDF3" stroke-width="2" stroke-linecap="round"><path d=${v.tgIcon} /></svg>${v.tgLabel}</button>
    <span aria-hidden="true" style="width:52px;height:36px;border-radius:18px;background:rgba(16,48,27,.82);display:flex;align-items:center;justify-content:center;gap:4px"><span class="dot"></span><span class="dot"></span><span class="dot"></span></span>
  </div>`;
}

// ───────── Новости ─────────
function News({ v }) {
  return html`<div class="scr scroll" style=${`padding-top:${v.top}px`}>
    <div style=${`display:flex;align-items:center;gap:6px;padding:0 20px 14px;margin-left:${v.cartML}px`}>
      ${v.notTg && html`<${Back} v=${v} onClick=${v.go.home} />`}
      <h1 style=${`margin:0;font-family:${SERIF};font-weight:800;font-size:36px;line-height:1.1;letter-spacing:-.015em;color:#0C3A1D`}>${v.t.news}</h1>
    </div>
    ${!v.news.length && html`<p style="margin:0;padding:0 20px;font-size:17px">${v.t.noNews}</p>`}
    ${v.news.map((n) => html`<article key=${n.id}>
      <div style=${`height:176px;background:${n.bg};display:flex;justify-content:center;align-items:flex-end;overflow:hidden`}><img src=${n.img} alt="" style="width:auto;max-width:250px;height:166px;object-fit:contain;object-position:50% 100%" /></div>
      <div style="padding:16px 20px 26px;display:flex;flex-direction:column;align-items:flex-start;gap:8px">
        <h2 style=${`margin:0;font-family:${SERIF};font-weight:800;font-size:27px;line-height:1.05;color:#0C3A1D`}>${n.title}</h2>
        <p style="margin:0;font-size:17px;line-height:1.4;white-space:pre-line">${n.text}</p>
        ${n.note && html`<p style="margin:0;font-size:15px;line-height:1.35;color:#3E5A45">${n.note}</p>`}
        ${n.open && html`<button type="button" class="press" onClick=${n.open} style=${`margin-top:4px;min-height:48px;padding:0 20px;border:0;border-radius:${v.rs}px;background:#0C4A24;color:#FFFDF3;font:600 16px ${F};cursor:pointer`}>${n.action}</button>`}
      </div>
    </article>`)}
    <div style=${`height:${v.ctaPad}px`}></div>
  </div>`;
}

const SCREEN_VIEWS = { news: News, onboard: Onboard, chat: Chat, home: Home, menu: Menu, product: Product, cart: Cart, status: Status, garden: Garden, places: Places };

// views — экраны, которые рабочее приложение заменяет или добавляет
export function PhoneApp({ v, st, set, views }) {
  const View = views?.[v.screen] || SCREEN_VIEWS[v.screen] || Onboard;
  return html`<div class="qara" lang=${st.lang} style=${`width:${v.W}px;height:${v.H}px;background:${v.th.paper}`}>
    <${View} key=${v.screen} v=${v} st=${st} set=${set} />
    ${v.navIos && html`<${NavIos} v=${v} />`}
    ${v.navAndroid && html`<${NavAndroid} v=${v} />`}
    ${v.navTg && html`<${NavTg} v=${v} />`}
    ${v.tg && !v.live && v.screen !== 'chat' && v.screen !== 'onboard' && html`<${TgTop} v=${v} />`}
  </div>`;
}
