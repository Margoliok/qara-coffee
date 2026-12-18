// Меню и кофейни Qara Coffee: данные демо и начальное наполнение базы сервера.
// Цвет плитки задаётся кодом (LI, PK...), сами оттенки зависят от сезона, см. js/qara.js.

const CATS = [
  ['coffee', 'Кофе', 'Кофе', 'assets/img/1c2d554cc8cf58d8c9160d6c9735443c.webp', 'LI'],
  ['crois', 'Круассандар', 'Круассаны', 'assets/img/2295a6f97331eec0082bbaabe21e08b6.webp', 'YE'],
  ['tea', 'Шәй', 'Чай', 'assets/img/45c267c7ace4ac6b6d5b3fff1ff320ba.webp', 'RV'],
  ['dess', 'Десерттер', 'Десерты', 'assets/img/524eb86535705a7027cf296184dbf36e.webp', 'DP'],
  ['food', 'Тойымды тағамдар', 'Сытная еда', 'assets/img/862638d2749b23c7c58b4a2a05ca0ae9.webp', 'CO'],
  ['salad', 'Салаттар, таңғы ас', 'Салаты, завтраки', 'assets/img/26b8149b2e20d2616b8ddd40560a2b1b.webp', 'LI']
];

// id, категория, название (kk, ru), фото, цена или цены по размерам, цвет, цены декафа
const ITEMS = [
  ['latte', 'coffee', 'Latte', 'Латте', 'assets/img/2ca2d2bdf4e06b305fa566197eb1ca7e.webp', { 350: 950, 450: 1050 }, 'PK', { 350: 1600, 450: 1800 }],
  ['cappuccino', 'coffee', 'Cappuccino', 'Капучино', 'assets/img/1c2d554cc8cf58d8c9160d6c9735443c.webp', { 350: 1000, 450: 1100 }, 'LI', { 350: 1600, 450: 1800 }],
  ['americano', 'coffee', 'Americano', 'Американо', 'assets/img/456f8176fe210d9cfd0a923a7feec2e0.webp', { 350: 800, 450: 850 }, 'DP', { 350: 1100, 450: 1200 }],
  ['raf', 'coffee', 'Raf', 'Раф', 'assets/img/2a90b9ef36ce5e4719705054b3b40634.webp', { 350: 1300 }, 'YE'],
  ['matcha', 'coffee', 'Матча', 'Матча', 'assets/img/7b9b3c43a99b8f0adec3ca2c2051dcf1.webp', { 250: 900, 350: 1200 }, 'RV'],
  ['cocoa', 'coffee', 'Ыстық шоколад', 'Горячий шоколад', 'assets/img/cb152a79ad19719506aaa3540de6d28d.webp', { 350: 1000 }, 'PK'],
  ['bumble', 'coffee', 'Бамбл', 'Бамбл', 'assets/img/cdf8372f94ac99d7bf1b6f7d7697422c.webp', { 450: 1100 }, 'LI'],
  ['icelatte', 'coffee', 'Ice Latte', 'Айс-латте', 'assets/img/58255ea22688aac3cbea39641a32f5ee.webp', { 450: 1100 }, 'DP'],
  ['icematcha', 'coffee', 'Ice Matcha', 'Айс-матча', 'assets/img/73f83c35a2a2227c89c86b1327920b45.webp', { 450: 1200 }, 'CO'],
  ['iceamericano', 'coffee', 'Ice Americano', 'Айс-американо', 'assets/img/b5dd51f64cdc860c5f29a196d8f89518.webp', { 450: 1000 }, 'RV'],
  ['teaberry', 'tea', 'Жидекті шәй', 'Ягодный чай', 'assets/img/45c267c7ace4ac6b6d5b3fff1ff320ba.webp', { 450: 990, s: 1600 }, 'LI'],
  ['teaginger', 'tea', 'Зімбірлі шәй', 'Имбирный чай', 'assets/img/6f1cce4fc22caf33c0e163fd7f87d056.webp', { 450: 990, s: 1600 }, 'PK'],
  ['teabuck', 'tea', 'Шырғанақ шәй', 'Облепиховый чай', 'assets/img/6f1cce4fc22caf33c0e163fd7f87d056.webp', { 450: 990, s: 1600 }, 'RV'],
  ['teamor', 'tea', 'Мароккандық шәй', 'Марокканский чай', 'assets/img/45c267c7ace4ac6b6d5b3fff1ff320ba.webp', { 450: 990, s: 1600 }, 'YE'],
  ['cr1', 'crois', 'Классикалық круассан', 'Классический круассан', 'assets/img/fbfcbdf229e15fdc652d16bf0bae7116.webp', 900, 'LI'],
  ['cr2', 'crois', 'Бадамды круассан', 'Миндальный круассан', 'assets/img/9a9352ce1cef2efd242bc7614f7673a3.webp', 1200, 'DP'],
  ['cr3', 'crois', 'Ванильді кремді круассан', 'Круассан с ванильным кремом', 'assets/img/97171160a9a2236e0a8944a2ff9ee3af.webp', 1200, 'PK'],
  ['cr4', 'crois', 'Шоколадты круассан', 'Шоколадный круассан', 'assets/img/2295a6f97331eec0082bbaabe21e08b6.webp', 1200, 'RV'],
  ['cr5', 'crois', 'Пістелі круассан', 'Фисташковый круассан', 'assets/img/47ed6015f8f593a4eac774e3a9a72dc8.webp', 1200, 'BL'],
  ['cr6', 'crois', 'Арқан балық қосылған круассан', 'Круассан с лососем', 'assets/img/4729b67c32820fe08abdd30ec4566c8b.webp', 1500, 'YE'],
  ['d1', 'dess', '«Балды» торты', 'Торт «Медовик»', 'assets/img/4b924c28ffdb8c392f40a3b318076373.webp', 900, 'RV'],
  ['d2', 'dess', '«Наполеон» торты', 'Торт «Наполеон»', 'assets/img/f3e38eb1a0e307b358b64455e79d5cc8.webp', 900, 'DP'],
  ['d3', 'dess', '«Орео» торты', 'Торт «Орео»', 'assets/img/524eb86535705a7027cf296184dbf36e.webp', 1300, 'PK'],
  ['d4', 'dess', 'Испан чизкейкі', 'Испанский чизкейк', 'assets/img/c1215a45c2141eb1694dbcdc4ac9abfc.webp', 1200, 'LI'],
  ['d5', 'dess', 'Пончик', 'Пончик', 'assets/img/b844946af7ce0045e1ae735fd30432f1.webp', 600, 'BL'],
  ['f1', 'food', 'Күркетауық етті панини', 'Панини с индейкой', 'assets/img/862638d2749b23c7c58b4a2a05ca0ae9.webp', 1500, 'YE'],
  ['f2', 'food', 'Шұжық етімен сэндвич', 'Сэндвич с колбасой', 'assets/img/862638d2749b23c7c58b4a2a05ca0ae9.webp', 1200, 'RV'],
  ['f3', 'food', 'Француз хот-догы', 'Французский хот-дог', 'assets/img/b9613bdd8b8b840fb74569658543ae8d.webp', 890, 'LI'],
  ['f4', 'food', 'Хот-дог', 'Хот-дог', 'assets/img/b9613bdd8b8b840fb74569658543ae8d.webp', 1200, 'PK'],
  ['s1', 'salad', 'Боул (ассортименте)', 'Боул (в ассортименте)', 'assets/img/26b8149b2e20d2616b8ddd40560a2b1b.webp', 1900, 'PK'],
  ['s2', 'salad', '«Цезарь» салаты', 'Салат «Цезарь»', 'assets/img/26b8149b2e20d2616b8ddd40560a2b1b.webp', 1700, 'YE'],
  ['s3', 'salad', 'Ірімшік құймақтары', 'Сырники', 'assets/img/626384b1a8b3270f2249dbc499c752b1.webp', 1100, 'RV']
];

// адрес (kk, ru), коротко (kk, ru), пометка (kk, ru)
const PLACES = [
  ['Мақсұт Нәрікбаев көшесі, 22', 'Максута Нарикбаева, 22', 'Нәрікбаев, 22', 'Нарикбаева, 22', 'Астана', 'Астана'],
  ['Керей, Жәнібек хандар, 44', 'Керей, Жанибек хандар, 44', 'Керей, Жәнібек, 44', 'Керей, Жанибек, 44', 'Астана', 'Астана'],
  ['Ұлы Дала даңғылы, 58', 'проспект Улы Дала, 58', 'Ұлы Дала, 58', 'Улы Дала, 58', 'Астана', 'Астана'],
  ['Әл-Фараби, 34', 'Аль-Фараби, 34', 'Әл-Фараби, 34', 'Аль-Фараби, 34', 'Nova City 8, жаңа кофехана', 'Nova City 8, новая кофейня']
];

// Добавки: id, группа (milk: выбирают одно, extra: сколько угодно), название (kk, ru), цена.
// Цены тестовые. На сервере добавки выключены, пока управляющий не подтвердит цены.
const ADDONS = [
  ['oat', 'milk', 'Сұлы сүті', 'Овсяное молоко', 300],
  ['coconut', 'milk', 'Кокос сүті', 'Кокосовое молоко', 300],
  ['almond', 'milk', 'Бадам сүті', 'Миндальное молоко', 300],
  ['vanilla', 'extra', 'Ваниль сиропы', 'Ванильный сироп', 200],
  ['caramel', 'extra', 'Карамель сиропы', 'Карамельный сироп', 200],
  ['hazelnut', 'extra', 'Жаңғақ сиропы', 'Ореховый сироп', 200],
  ['shot', 'extra', 'Эспрессо порциясы', 'Порция эспрессо', 250]
];
const MILK = ['oat', 'coconut', 'almond'], SYRUP = ['vanilla', 'caramel', 'hazelnut'];
const FITS = {
  latte: [...MILK, ...SYRUP, 'shot'], cappuccino: [...MILK, ...SYRUP, 'shot'], raf: [...MILK, ...SYRUP, 'shot'], icelatte: [...MILK, ...SYRUP, 'shot'],
  matcha: [...MILK, ...SYRUP], icematcha: [...MILK, ...SYRUP], cocoa: [...MILK, ...SYRUP],
  americano: [...SYRUP, 'shot'], iceamericano: [...SYRUP, 'shot'], bumble: ['shot']
};

// Новости. link: garden, places, menu:<раздел> или пусто. branch: о какой кофейне речь.
// evening: новость о вечерней скидке, {from}, {percent} и {cats} берутся из её настроек.
const NEWS = [
  { id: 'evening', img: 'assets/img/2295a6f97331eec0082bbaabe21e08b6.webp', link: 'menu:crois', branch: null, evening: true,
    titleKk: '{from}-ден кейін −{percent}%', titleRu: 'После {from} скидка {percent}%',
    textKk: 'Күн сайын {from}-ден жабылғанға дейін бағасы төмен: {cats}. Тапсырыс бергенде жеңілдік өзі есептеледі.',
    textRu: 'Каждый день с {from} до закрытия дешевле: {cats}. Скидка посчитается сама, когда вы оформите заказ.' },
  { id: 'nova', img: 'assets/img/27e4d482eda3159361c250b47595c0dc.webp', link: 'places', branch: 'b4', evening: false,
    titleKk: 'Nova City-де жаңа кофехана', titleRu: 'Новая кофейня в Nova City',
    textKk: 'Мекенжайы: Әл-Фараби, 34, Nova City 8. Танысуға келіңіз!',
    textRu: 'Адрес: Аль-Фараби, 34, Nova City 8. Заходите познакомиться!' },
  { id: 'cat', img: 'assets/img/918dd2479956234fc50b907560b00eb2.webp', link: 'places', branch: 'b2', evening: false,
    titleKk: 'Кофеханада мысық тұрады', titleRu: 'В кофейне живёт кот',
    textKk: 'Мысығымыз Керей, Жәнібек хандар көшесіндегі 44-үйде тұрады. Кофе ішіп, оны сипап кетіңіз.',
    textRu: 'Наш кот живёт на Керей, Жанибек хандар, 44. Приходите выпить кофе и погладить его.' },
  { id: 'seventh', img: 'assets/img/0b763b3ba8b7341e4de67bef325856f9.webp', link: 'garden', branch: null, evening: false,
    titleKk: 'Жетінші кофе сыйлық', titleRu: 'Седьмой кофе в подарок',
    textKk: 'Қосымша арқылы алты кофе алсаңыз, жетіншісі тегін. Бонус тапсырысты алған кезде қосылады.',
    textRu: 'Купите через приложение шесть кофе, и седьмой бесплатно. Бонус приходит, когда вы забираете заказ.' }
];
/** Рисунки для новостей помимо фотографий меню */
export const NEWS_PICS = [...new Set([...NEWS.map((n) => n.img), 'assets/img/72d3c4eed65ff55963a6375e729a2316.webp', 'assets/img/a65c9b316dbefe8a30a7a5edfce8d754.webp', 'assets/img/29e44d7ac8c2f5f53f42a73e6e8713ad.webp', 'assets/img/fc7782821eba4fcc50af351888d45cff.webp'])];

const sizes = (p, dec) => (typeof p === 'number'
  ? [{ size: '', price: p, decaf: null }]
  : Object.keys(p).map((size) => ({ size, price: p[size], decaf: dec?.[size] ?? null })));

export const DEMO = {
  categories: CATS.map(([id, kk, ru, img, color]) => ({ id, kk, ru, img, color })),
  items: ITEMS.map(([id, cat, kk, ru, img, p, color, dec]) => ({ id, cat, kk, ru, img, color, stamp: cat === 'coffee', stop: false, variants: sizes(p, dec), addons: FITS[id] || [] })),
  addons: ADDONS.map(([id, grp, kk, ru, price]) => ({ id, grp, kk, ru, price, stop: false })),
  news: NEWS,
  evening: { on: true, percent: 20, from: '20:00', cats: ['crois', 'dess', 'food'] },
  branches: PLACES.map(([kk, ru, shortKk, shortRu, noteKk, noteRu], i) => ({ id: 'b' + (i + 1), kk, ru, shortKk, shortRu, noteKk, noteRu, cat: i === 1 })),
  usual: [{ id: 'latte', size: '450', decaf: false, addons: [], n: 1 }, { id: 'cr3', size: '', decaf: false, addons: [], n: 1 }]
};
