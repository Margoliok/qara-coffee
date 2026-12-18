// Экраны, которых нет в макете: вход через Telegram, карточка заказа, история. Стиль общий с js/views.js.
import { html } from '../js/vendor/preact-htm.js';
import { Flakes } from '../js/views.js';

const F = "'Golos Text', sans-serif";
const SERIF = 'Piazzolla, Georgia, serif';
const money = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ' ') + ' ₸';
const textBtn = (color = '#0C4A24') => `min-height:44px;padding:0;border:0;background:none;font:600 16px ${F};color:${color};cursor:pointer`;

export const texts = (lang) => {
  const L = (k, r) => (lang === 'kk' ? k : r);
  return {
    share: L('Нөмірмен бөлісу', 'Поделиться номером'), sharing: L('Нөміріңізді күтіп тұрмыз…', 'Ждём ваш номер…'),
    whyPhone: L('Нөмір тапсырысты тауып беру үшін керек', 'Номер нужен, чтобы найти ваш заказ на кассе'),
    agree: L('Жеке деректерімді өңдеуге келісемін', 'Согласен на обработку персональных данных'), policy: L('Толығырақ', 'Подробнее'),
    oldTg: L('Telegram-ды жаңартыңыз немесе өз контактіңізді ботқа жіберіңіз', 'Обновите Telegram или отправьте свой контакт боту'),
    noPhone: L('Нөмір келмеді. Қайтадан көріңіз.', 'Номер не пришёл. Попробуйте ещё раз.'),
    orders: L('Тапсырыстарым', 'Мои заказы'), noOrders: L('Әзірге тапсырыс жоқ', 'Заказов пока нет'),
    cancel: L('Тапсырыстан бас тарту', 'Отменить заказ'), sure: L('Шынымен бас тартасыз ба?', 'Точно отменить?'), yes: L('Иә', 'Да, отменить'), no: L('Жоқ', 'Нет'),
    cantCancel: L('Бариста дайындай бастады. Бас тарту үшін кофеханаға айтыңыз.', 'Бариста уже готовит. Чтобы отменить, скажите в кофейне.'),
    gift: L('Сыйлық кофе', 'Кофе в подарок'), promo: L('Кешкі жеңілдік', 'Вечерняя скидка'), toPay: L('Кассада төлейсіз', 'К оплате на кассе'), paid: L('Барлығы', 'Итого'),
    code: L('Баристаға осы нөмірді айтыңыз', 'Назовите этот номер баристе'), at: L('Дайын болатын уақыты', 'Будет готово к'),
    slow: L('Кофехана әлі жауап бермеді. Күтуге немесе бас тартуға болады.', 'Кофейня ещё не ответила. Можно подождать или отменить.'),
    wipe: L('Деректерімді жою', 'Удалить мои данные'), wipeSure: L('Нөміріңіз, тарихыңыз және жиналған бонустар жойылады', 'Удалим номер, историю и накопленные бонусы'), wipeYes: L('Жою', 'Удалить'),
    wiped: L('Деректеріңіз жойылды. Қосымшаны жабуға болады.', 'Данные удалены. Приложение можно закрыть.'),
    title: {
      new: L('Кофехана жауабын күтіп тұрмыз', 'Ждём ответа кофейни'), rejected: L('Кешіріңіз, орындай алмаймыз', 'Извините, не сможем приготовить'),
      cancelled: L('Тапсырыс тоқтатылды', 'Заказ отменён'), no_show: L('Тапсырыс алынбады', 'Заказ не забрали'), picked_up: L('Ас болсын!', 'Приятного кофе!')
    },
    status: {
      new: L('Жауап күтуде', 'Ждёт ответа'), accepted: L('Қабылданды', 'Принят'), in_progress: L('Дайындалып жатыр', 'Готовим'), ready: L('Дайын', 'Готов, забирайте'),
      picked_up: L('Берілді', 'Получен'), rejected: L('Кофехана бас тартты', 'Кофейня отклонила'), cancelled: L('Бас тартылды', 'Отменён'), no_show: L('Алынбады', 'Не забрали')
    },
    reason: { stock: L('Өнім таусылды', 'Закончились продукты'), busy: L('Қазір тапсырыс өте көп', 'Сейчас слишком много заказов'), closing: L('Кофехана жабылып жатыр', 'Кофейня закрывается'), equipment: L('Құрылғы істемей тұр', 'Не работает оборудование') },
    err: {
      network: L('Байланыс жоқ. Тапсырыс екі рет кетпейді, қайта басып көріңіз.', 'Нет связи. Нажмите ещё раз, заказ не задвоится.'),
      evening: L('Кешкі жеңілдік басталды, сома азайды. Тексеріп, қайта басыңыз.', 'Началась вечерняя скидка, сумма стала меньше. Проверьте её и оформите заказ.'),
      total_changed: L('Баға немесе сыйлық өзгерді. Соманы тексеріп, қайта басыңыз.', 'Изменилась цена или подарок. Проверьте сумму и нажмите ещё раз.'),
      menu_changed: L('Мәзір өзгерді. Себетті тексеріңіз.', 'Меню изменилось. Проверьте корзину.'),
      stopped: L('Себетте таусылған өнім бар. Оны алып тастаңыз.', 'В корзине есть то, что закончилось. Уберите эти позиции.'),
      closing_soon: L('Жабылғанша үлгермейміз. Ертерек уақытты таңдаңыз.', 'Не успеем до закрытия. Выберите время пораньше.'),
      too_many_active: L('Алдымен дайын тұрған тапсырыстарды алыңыз.', 'Сначала заберите уже сделанные заказы.'),
      too_big: L('Бір тапсырыста 20 өнімнен артық болмайды.', 'В одном заказе не больше 20 позиций.'),
      bad_status: L('Бұл тапсырысты енді өзгертуге болмайды.', 'Этот заказ уже нельзя изменить.'),
      has_active_orders: L('Алдымен белсенді тапсырысты аяқтаңыз.', 'Сначала завершите активный заказ.'),
      too_fast: L('Сәл күтіп, қайта көріңіз.', 'Подождите немного и попробуйте снова.'),
      other: L('Бірдеңе дұрыс болмады. Қайта көріңіз.', 'Что-то пошло не так. Попробуйте ещё раз.')
    }
  };
};

const lineText = (l, lang) => l[lang] + (l.size ? (l.size === 's' ? (lang === 'kk' ? ', шәйнек' : ', чайник') : `, ${l.size} мл`) : '') + (l.decaf ? ', декаф' : '') + l.addons.map((a) => ', ' + a[lang].toLowerCase()).join('') + (l.n > 1 ? ` × ${l.n}` : '');
export const clock = (iso) => new Date(iso).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Almaty' });

// ───────── Вход: согласие и номер ─────────
export function Onboard({ v, st, set }) {
  const x = v.x, off = !st.agree || st.busy;
  return html`<div class="scr">
    <img src=${v.im.on} alt=${v.t.horseAlt} style="position:absolute;left:0;top:0;width:100%;height:auto;display:block" />
    <${Flakes} v=${v} />
    <div style=${`position:absolute;left:24px;right:24px;top:${v.top + 14}px;display:flex;flex-direction:column;gap:10px`}>
      <h1 style=${`margin:0;font-family:${SERIF};font-weight:800;font-size:54px;line-height:.94;letter-spacing:-.02em;color:${v.th.on}`}>Dream big,<br />drink Qara</h1>
      <p style=${`margin:0;max-width:${v.subW}px;font-size:17px;line-height:1.35;font-weight:500;color:${v.th.onInk}`}>${v.t.onSub}</p>
    </div>
    <div style=${`position:absolute;left:0;right:0;bottom:0;background:${v.th.paper}`}>
      <svg aria-hidden="true" width="100%" height="14" style="display:block"><defs><pattern id="bq1" width="20" height="14" patternUnits="userSpaceOnUse"><rect width="20" height="14" fill="#D93A2B" /><path d="M0 11 L5 3 L10 11 L15 3 L20 11" fill="none" stroke="#F5C433" stroke-width="2.4" /></pattern></defs><rect width="100%" height="14" fill="url(#bq1)" /></svg>
      <div style=${`padding:16px 24px ${v.ctaPad}px;display:flex;flex-direction:column;gap:10px`}>
        <div style="font-size:15px;font-weight:500">${x.whyPhone}</div>
        <div style="display:flex;align-items:center;gap:10px;min-height:44px">
          <input id="agree" type="checkbox" checked=${!!st.agree} onChange=${(e) => set({ agree: e.target.checked })} style="flex:none;width:24px;height:24px;margin:0;accent-color:#0C4A24" />
          <label for="agree" style="flex:1;font-size:15px;line-height:1.3">${x.agree}</label>
          ${v.privacyUrl && html`<button type="button" onClick=${v.openPolicy} style=${textBtn() + ';text-decoration:underline'}>${x.policy}</button>`}
        </div>
        ${st.notice && html`<div role="alert" style="font-weight:600;line-height:1.3;color:#B3291E">${st.notice}</div>`}
        <button type="button" class="press" disabled=${off} onClick=${v.share} style=${`height:56px;border:0;border-radius:${v.r}px;background:${off ? '#8A9A78' : '#0C4A24'};color:#FFFDF3;font:600 18px ${F};cursor:pointer`}>${st.busy ? x.sharing : x.share}</button>
        <div style="display:flex;justify-content:space-between;align-items:center">
          <button type="button" onClick=${v.skip} style=${textBtn() + ';font-weight:500'}>${v.t.later}</button>
          <button type="button" onClick=${v.swap} style=${textBtn()}>${v.t.other}</button>
        </div>
      </div>
    </div>
  </div>`;
}

// ───────── Карточка на экране статуса ─────────
export function StatusCard({ v, o, st, set }) {
  const x = v.x, open = ['new', 'accepted', 'in_progress', 'ready'].includes(o.status);
  const wait = o.status === 'new' && Date.now() - new Date(o.createdAt) > 180_000;
  return html`<div style="display:flex;flex-direction:column;gap:12px;padding-bottom:8px">
    <div style=${`background:${v.th.card};color:#10301B;border-radius:${v.rs}px;padding:14px;display:flex;flex-direction:column;gap:10px`}>
      ${o.reason && html`<div style="font-weight:600">${x.reason[o.reason]}</div>`}
      ${wait && html`<div style="font-weight:600;color:#B3291E;line-height:1.3">${x.slow}</div>`}
      ${open && html`<div style="display:flex;align-items:center;gap:14px"><span style=${`font-family:${SERIF};font-weight:800;font-size:46px;line-height:1`}>${o.number}</span><div style="font-weight:600;line-height:1.25">${x.code}<div style="font-size:15px;font-weight:400;margin-top:2px">${v.place(o)}</div></div></div>`}
      ${open && o.readyAt && o.status !== 'ready' && html`<div style="font-size:15px">${x.at} ${clock(o.readyAt)}</div>`}
      <div style=${`${open || o.reason ? `border-top:1.5px solid ${v.th.line};padding-top:8px;` : ''}display:flex;flex-direction:column;gap:4px;font-size:15px`}>
        ${o.lines.map((l) => html`<div style="display:flex;justify-content:space-between;gap:10px"><span>${lineText(l, st.lang)}</span><span style="white-space:nowrap">${money(l.price * l.n)}</span></div>`)}
        ${o.promo > 0 && html`<div style="display:flex;justify-content:space-between;font-weight:600;color:#B3291E"><span>${x.promo}</span><span>−${money(o.promo)}</span></div>`}
        ${o.gift > 0 && html`<div style="display:flex;justify-content:space-between;font-weight:600;color:#B3291E"><span>${x.gift}</span><span>−${money(o.gift)}</span></div>`}
        <div style="display:flex;justify-content:space-between;font-weight:600;font-size:17px"><span>${open ? x.toPay : x.paid}</span><span>${money(o.total)}</span></div>
      </div>
    </div>
    ${st.notice && html`<div role="alert" style="font-weight:600;line-height:1.3">${st.notice}</div>`}
    ${['new', 'accepted'].includes(o.status) && (st.asking
      ? html`<div style="display:flex;align-items:center;gap:18px"><span style="flex:1;font-weight:600">${x.sure}</span><button type="button" onClick=${() => v.cancel(o)} disabled=${st.busy} style=${textBtn('inherit') + ';text-decoration:underline'}>${x.yes}</button><button type="button" onClick=${() => set({ asking: false })} style=${textBtn('inherit')}>${x.no}</button></div>`
      : html`<button type="button" onClick=${() => set({ asking: true })} style=${textBtn('inherit') + ';align-self:flex-start;text-decoration:underline'}>${x.cancel}</button>`)}
    ${o.status === 'in_progress' && html`<div style="font-size:15px;line-height:1.3">${x.cantCancel}</div>`}
  </div>`;
}

// ───────── Блок на главной: закрыто, активные заказы, история ─────────
export function HomeExtra({ v }) {
  const row = (bg, fg) => `width:100%;min-height:62px;border:0;padding:10px 20px;display:flex;align-items:center;gap:12px;background:${bg};color:${fg};font:600 16px ${F};text-align:left;cursor:pointer`;
  const arrow = (c) => html`<svg aria-hidden="true" width="9" height="15" viewBox="0 0 9 15" fill="none" stroke=${c} stroke-width="2.4"><path d="m1.5 1.5 6 6-6 6" /></svg>`;
  return html`
    ${!v.shop.open && html`<button type="button" onClick=${v.go.places} style=${row('#7A1F16', '#FFFDF3')}><span style="flex:1">${v.shop.text}</span>${arrow('#FFFDF3')}</button>`}
    ${v.active.map((o) => html`<button type="button" key=${o.id} onClick=${() => v.openOrder(o)} style=${row(o.status === 'ready' ? '#F5C433' : '#0C4A24', o.status === 'ready' ? '#10301B' : '#FFFDF3')}><span style=${`font-family:${SERIF};font-weight:800;font-size:26px`}>${o.number}</span><span style="flex:1">${v.x.status[o.status]}</span>${arrow(o.status === 'ready' ? '#10301B' : '#FFFDF3')}</button>`)}
    ${v.showOrders && html`<button type="button" onClick=${v.openOrders} style=${row(v.th.paper, '#10301B')}><span style="flex:1">${v.x.orders}</span>${arrow('#10301B')}</button>`}`;
}

// ───────── Мои заказы ─────────
export function Orders({ v, st, set }) {
  const x = v.x;
  return html`<div class="scr scroll" style=${`padding:${v.top}px 20px ${v.ctaPad + 10}px`}>
    <div style="display:flex;align-items:center;gap:6px">
      ${v.notTg && html`<button type="button" onClick=${v.go.home} aria-label=${v.t.back} style="width:44px;height:44px;margin-left:-12px;border:0;background:none;display:grid;place-items:center;cursor:pointer"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="#10301B" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d=${v.backIcon} /></svg></button>`}
      <h1 style=${`margin:0;font-family:${SERIF};font-weight:800;font-size:36px;line-height:1.1;letter-spacing:-.015em;color:#0C3A1D`}>${x.orders}</h1>
    </div>
    ${st.history?.length === 0 && html`<p style="font-size:17px">${x.noOrders}</p>`}
    ${(st.history || []).map((o) => html`<button type="button" key=${o.id} onClick=${() => v.openOrder(o)} style=${`width:100%;padding:14px 0;border:0;border-bottom:1.5px solid ${v.th.line};background:none;text-align:left;font:400 16px/1.35 ${F};color:#10301B;cursor:pointer`}>
      <span style="display:flex;justify-content:space-between;font-weight:600"><span>№ ${o.number}, ${new Date(o.createdAt).toLocaleDateString('ru-RU', { day: 'numeric', month: '2-digit', timeZone: 'Asia/Almaty' })} ${clock(o.createdAt)}</span><span>${money(o.total)}</span></span>
      <span style="display:block;font-size:15px">${o.lines.map((l) => lineText(l, st.lang)).join('; ')}</span>
      <span style="display:block;font-size:15px;color:#3E5A45">${x.status[o.status]}</span>
    </button>`)}
    <div style="margin-top:22px;display:flex;flex-direction:column;align-items:flex-start;gap:4px">
      ${st.notice && html`<div role="alert" style="font-weight:600;color:#B3291E">${st.notice}</div>`}
      ${st.wiping ? html`<div style="font-weight:600">${x.wipeSure}</div><div style="display:flex;gap:22px"><button type="button" disabled=${st.busy} onClick=${v.wipe} style=${textBtn('#B3291E')}>${x.wipeYes}</button><button type="button" onClick=${() => set({ wiping: false })} style=${textBtn()}>${x.no}</button></div>`
      : html`<button type="button" onClick=${() => set({ wiping: true, notice: '' })} style=${textBtn('#3E5A45') + ';font-weight:500;text-decoration:underline'}>${x.wipe}</button>`}
    </div>
  </div>`;
}
