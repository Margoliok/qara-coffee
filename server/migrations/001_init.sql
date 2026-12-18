-- Деньги хранятся целыми тенге, время в UTC (timestamptz).

create table settings (key text primary key, value jsonb not null);

create table locations (
  id text primary key,
  kk text not null, ru text not null,
  short_kk text not null, short_ru text not null,
  has_cat boolean not null default false,
  active boolean not null default false,          -- подключена к приложению
  hours jsonb not null,                           -- 7 дней с понедельника: ["08:00","22:00"] или null
  paused_until timestamptz,
  order_seq integer not null default 0,
  offline_alerted boolean not null default false,
  sort integer not null default 0
);

create table categories (
  id text primary key, kk text not null, ru text not null,
  img text not null, color text not null, sort integer not null default 0
);

create table items (
  id text primary key,
  category_id text not null references categories(id),
  kk text not null, ru text not null, img text not null, color text not null,
  stamp boolean not null default false,           -- участвует в лояльности
  active boolean not null default true,
  sort integer not null default 0
);

create table variants (
  item_id text not null references items(id) on delete cascade,
  size text not null default '',
  price integer not null check (price > 0),
  decaf_price integer check (decaf_price > 0),
  sort integer not null default 0,
  primary key (item_id, size)
);

create table stop_list (
  location_id text not null references locations(id),
  item_id text not null references items(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (location_id, item_id)
);

create table customers (
  id bigint generated always as identity primary key,
  telegram_id bigint unique,                      -- один из способов входа, аккаунт от него не зависит
  first_name text not null default '',
  phone text,
  lang text not null default 'kk' check (lang in ('kk', 'ru')),
  location_id text references locations(id),
  consent_at timestamptz, consent_version text,
  bot_blocked boolean not null default false,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table staff (
  id bigint generated always as identity primary key,
  name text not null,
  role text not null check (role in ('barista', 'manager')),
  pin_hash text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table devices (
  id bigint generated always as identity primary key,
  location_id text not null references locations(id),
  code_hash text unique, code_expires_at timestamptz,
  token_hash text unique,
  last_seen_at timestamptz,
  pin_fails integer not null default 0, pin_locked_until timestamptz,
  revoked boolean not null default false,
  created_at timestamptz not null default now()
);

create table sessions (
  token_hash text primary key,
  customer_id bigint references customers(id) on delete cascade,
  staff_id bigint references staff(id) on delete cascade,
  device_id bigint references devices(id) on delete cascade,
  expires_at timestamptz not null,
  check ((customer_id is not null) <> (staff_id is not null and device_id is not null))
);

create table orders (
  id uuid primary key default gen_random_uuid(),
  number integer not null,
  customer_id bigint not null references customers(id),
  location_id text not null references locations(id),
  status text not null default 'new'
    check (status in ('new', 'accepted', 'in_progress', 'ready', 'picked_up', 'rejected', 'cancelled', 'no_show')),
  subtotal integer not null, gift_discount integer not null default 0,
  total integer not null check (total >= 0 and total = subtotal - gift_discount),
  ready_at timestamptz,                           -- null: как можно скорее
  reason text,
  request_key text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (customer_id, request_key)
);
create index orders_board on orders (location_id, created_at) where status in ('new', 'accepted', 'in_progress', 'ready');
create index orders_by_customer on orders (customer_id, created_at desc);
create index orders_by_location on orders (location_id, updated_at desc);

create table order_lines (
  order_id uuid not null references orders(id) on delete cascade,
  pos integer not null,
  item_id text not null, kk text not null, ru text not null,
  size text not null, decaf boolean not null,
  qty integer not null check (qty > 0), price integer not null, stamp boolean not null,
  primary key (order_id, pos)
);

create table order_events (
  id bigint generated always as identity primary key,
  order_id uuid not null references orders(id) on delete cascade,
  from_status text, to_status text not null,
  staff_id bigint references staff(id),           -- null: сам гость
  created_at timestamptz not null default now()
);

-- Баланс гостя: сумма delta. Каждое событие заказа попадает сюда не более одного раза.
create table stamp_ledger (
  id bigint generated always as identity primary key,
  customer_id bigint not null references customers(id),
  order_id uuid references orders(id),
  kind text not null check (kind in ('earn', 'gift', 'gift_return')),
  delta integer not null,
  created_at timestamptz not null default now(),
  unique (order_id, kind)
);
create index stamp_ledger_customer on stamp_ledger (customer_id);

create table staff_log (
  id bigint generated always as identity primary key,
  staff_id bigint references staff(id), device_id bigint references devices(id),
  action text not null, detail jsonb not null default '{}',
  created_at timestamptz not null default now()
);

-- Очередь сообщений бота
create table outbox (
  id bigint generated always as identity primary key,
  chat_id bigint not null, customer_id bigint references customers(id),
  order_id uuid references orders(id), kind text not null,
  text text not null, button text,
  attempts integer not null default 0,
  next_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '1 hour',
  sent_at timestamptz, failed_at timestamptz, error text,
  created_at timestamptz not null default now(),
  unique (order_id, kind)
);
create index outbox_due on outbox (next_at) where sent_at is null and failed_at is null;
