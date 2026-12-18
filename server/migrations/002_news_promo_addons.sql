-- Добавки к напиткам, новости, вечерняя скидка

create table addons (
  id text primary key,
  grp text not null check (grp in ('milk', 'extra')),  -- milk: выбирают одно, extra: сколько угодно
  kk text not null, ru text not null,
  price integer not null check (price > 0),
  active boolean not null default false,                -- гости видят только подтверждённые управляющим
  sort integer not null default 0
);
create table item_addons (
  item_id text not null references items(id) on delete cascade,
  addon_id text not null references addons(id) on delete cascade,
  primary key (item_id, addon_id)
);
create table addon_stop (
  location_id text not null references locations(id),
  addon_id text not null references addons(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (location_id, addon_id)
);

create table news (
  id text primary key,
  title_kk text not null, title_ru text not null,
  text_kk text not null, text_ru text not null,
  img text not null,
  link text not null default '',                        -- garden, places, menu:<раздел> или пусто
  location_id text references locations(id),            -- о какой кофейне новость
  evening boolean not null default false,               -- видна, только пока включена вечерняя скидка
  published boolean not null default false,
  starts_on date, ends_on date,                         -- дни показа по Астане, включительно
  sort integer not null default 0,
  created_at timestamptz not null default now()
);

-- price: полная цена штуки с добавками, discount: вечерняя скидка на штуку
alter table order_lines
  add column addons jsonb not null default '[]',
  add column discount integer not null default 0,
  add check (discount >= 0 and discount <= price);
alter table orders add column promo_discount integer not null default 0 check (promo_discount >= 0);
alter table orders drop constraint orders_check;
alter table orders add constraint orders_total check (total >= 0 and total = subtotal - gift_discount - promo_discount);
