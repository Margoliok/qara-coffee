// Цена строки заказа. Один расчёт для демо, приложения гостя и сервера.

/**
 * Добавки строки; у корзин, сохранённых до появления добавок, их нет
 * @param {{ addons?: string[] }} line
 * @returns {string[]}
 */
export const addonsOf = (line) => (Array.isArray(line.addons) ? line.addons : []);

/** Одинаковые напитки с разными добавками лежат в корзине отдельно */
export const lineKey = (line) => [line.id, line.size, !!line.decaf, [...addonsOf(line)].sort().join('+')].join('|');

/**
 * Цена одной штуки. Скидка действует на саму позицию, добавки оплачиваются полностью.
 * item   — позиция меню: { cat, variants: [{ size, price, decaf }] }
 * addons — добавки меню: [{ id, price }]
 * promo  — вечерняя скидка: { percent, cats, now } или null
 * Возвращает null, если такого размера нет. full = base + add, price = full - off
 */
export function unitPrice(item, line, addons, promo) {
  const v = item?.variants.find((x) => x.size === line.size);
  if (!v) return null;
  const base = line.decaf && v.decaf != null ? v.decaf : v.price;
  const add = addonsOf(line).reduce((a, id) => a + (addons.find((x) => x.id === id)?.price ?? 0), 0);
  const off = promo?.now && promo.cats.includes(item.cat) ? base - Math.round(base * (100 - promo.percent) / 100) : 0;
  return { base, add, off, full: base + add, price: base + add - off };
}

/** Сумма корзины; позиции, которых больше нет в меню, не считаются */
export const cartTotal = (cart, menu, promo) =>
  cart.reduce((a, l) => a + (unitPrice(menu.items.find((i) => i.id === l.id), l, menu.addons, promo)?.price ?? 0) * l.n, 0);
