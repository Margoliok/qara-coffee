// Тексты бота. Приветствия совпадают с js/qara.js (t.botHello), это проверяет тест.
export type Lang = 'kk' | 'ru';

const HELLO: Record<string, Record<Lang, string>> = {
  summer: { kk: 'Сәлем! Осы жерден кофеге тапсырыс беріп, қызғалдақ жинайсыз. Алтауы жиналса, жетінші кофе сыйлық.', ru: 'Привет! Здесь можно заказать кофе и собирать тюльпаны. Соберёте шесть, и седьмой кофе в подарок.' },
  winter: { kk: 'Сәлем! Осы жерден кофеге тапсырыс беріп, жұлдыз жағасыз. Алтауы жанса, жетінші кофе сыйлық.', ru: 'Привет! Здесь можно заказать кофе и зажигать звёзды. Зажжёте шесть, и седьмой кофе в подарок.' },
  autumn: { kk: 'Сәлем! Осы жерден кофеге тапсырыс беріп, алма жинайсыз. Алтауы жиналса, жетінші кофе сыйлық.', ru: 'Привет! Здесь можно заказать кофе и собирать яблоки. Соберёте шесть, и седьмой кофе в подарок.' },
  spring: { kk: 'Сәлем! Осы жерден кофеге тапсырыс беріп, өрік гүлін ашасыз. Алты гүл ашылса, жетінші кофе сыйлық.', ru: 'Привет! Здесь можно заказать кофе и раскрывать цветы урюка. Раскроются шесть, и седьмой кофе в подарок.' }
};
export const hello = (season: string, lang: Lang) => (HELLO[season] ?? HELLO.winter!)[lang];

export const bot = {
  kk: {
    open: 'Қосымшаны ашу', menu: 'Мәзір',
    phoneSaved: 'Рақмет, нөміріңіз сақталды. Қосымшаға оралып, тапсырысты аяқтаңыз.',
    foreignContact: 'Өз нөміріңізді қосымшадағы батырма арқылы жіберіңіз.',
    other: 'Тапсырысты қосымшада рәсімдеу оңай, төмендегі батырманы басыңыз.'
  },
  ru: {
    open: 'Открыть приложение', menu: 'Меню',
    phoneSaved: 'Спасибо, номер сохранён. Вернитесь в приложение и завершите заказ.',
    foreignContact: 'Отправьте, пожалуйста, свой номер кнопкой в приложении.',
    other: 'Заказ удобнее оформить в приложении, нажмите кнопку ниже.'
  }
} satisfies Record<Lang, Record<string, string>>;

export const REASONS = {
  stock: { kk: 'өнім таусылды', ru: 'закончились продукты' },
  busy: { kk: 'қазір тапсырыс өте көп', ru: 'сейчас слишком много заказов' },
  closing: { kk: 'кофехана жабылып жатыр', ru: 'кофейня закрывается' },
  equipment: { kk: 'құрылғы істемей тұр', ru: 'не работает оборудование' }
} satisfies Record<string, Record<Lang, string>>;

const money = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, ' ') + ' ₸';

export function orderMessage(status: string, o: { number: number; total: number; reason: string | null; place: Record<Lang, string> }, lang: Lang): string | null {
  const why = REASONS[o.reason as keyof typeof REASONS]?.[lang];
  const t: Record<string, Record<Lang, string>> = {
    accepted: {
      kk: `№ ${o.number} тапсырыс қабылданды.\n${o.place.kk}\nАлған кезде төлейсіз: ${money(o.total)}`,
      ru: `Заказ № ${o.number} принят.\n${o.place.ru}\nОплата при получении: ${money(o.total)}`
    },
    ready: {
      kk: `№ ${o.number} тапсырыс дайын, келіп алыңыз.\n${o.place.kk}`,
      ru: `Заказ № ${o.number} готов, забирайте.\n${o.place.ru}`
    },
    rejected: {
      kk: `Кешіріңіз, № ${o.number} тапсырысты орындай алмаймыз${why ? ': ' + why : ''}.`,
      ru: `Извините, не сможем приготовить заказ № ${o.number}${why ? ': ' + why : ''}.`
    },
    cancelled: { kk: `№ ${o.number} тапсырыстан бас тарттыңыз.`, ru: `Вы отменили заказ № ${o.number}.` }
  };
  return t[status]?.[lang] ?? null;
}
