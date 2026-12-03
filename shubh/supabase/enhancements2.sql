-- Shubh enhancements 2: extra charges, profiles, wishlist collections, activity, notifications, returns.
-- Run in the Supabase SQL editor AFTER schema.sql, orders.sql and enhancements.sql. Safe to run again.

-- ───────────── 1. Diamond / stone / extra work charges on a product (all optional) ─────────────
create table if not exists product_charges (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid not null references products(id) on delete cascade,
  kind        text not null default 'other' check (kind in ('diamond','stone','work','other')),
  label       text not null,               -- shown to the customer, e.g. "Diamond work"
  note        text,                        -- the reason / details, e.g. "0.25 ct, VS1, F colour"
  amount      numeric(12,2) not null check (amount >= 0),   -- rupees, before GST
  sort_order  int not null default 0
);
create index if not exists product_charges_product_idx on product_charges(product_id);

-- Orders keep a snapshot of the extra charges so later edits never change a past bill.
alter table order_items add column if not exists extras jsonb not null default '[]'::jsonb;
alter table order_items add column if not exists extras_total bigint not null default 0;
alter table orders      add column if not exists delivered_at timestamptz;

-- ───────────── 2. Customer profile ─────────────
create table if not exists profiles (
  user_id          uuid primary key references auth.users(id) on delete cascade,
  full_name        text,
  mobile           text,
  email            text,
  address_line1    text,
  address_line2    text,
  city             text,
  state            text,
  pincode          text,
  gender           text check (gender in ('female','male','other','na')),
  dob              date,
  interests        text[] not null default '{}',                  -- jewellery type slugs the customer likes
  notify_topics    text[] not null default '{rates,new,offers}',  -- what they want to hear about
  whatsapp_opt_in  boolean not null default false,
  tracking_consent boolean not null default false,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- ───────────── 3. Wishlist and the customer's own collections ─────────────
create table if not exists wishlist_items (
  user_id       uuid not null references auth.users(id) on delete cascade,
  product_slug  text not null,
  created_at    timestamptz not null default now(),
  primary key (user_id, product_slug)
);
create table if not exists wishlist_collections (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 60),
  created_at  timestamptz not null default now(),
  unique (user_id, name)
);
create table if not exists wishlist_collection_items (
  collection_id uuid not null references wishlist_collections(id) on delete cascade,
  product_slug  text not null,
  added_at      timestamptz not null default now(),
  primary key (collection_id, product_slug)
);

-- ───────────── 4. Activity (only recorded for customers who agreed) ─────────────
create table if not exists activity_events (
  id            bigint generated always as identity primary key,
  user_id       uuid references auth.users(id) on delete set null,
  anon_id       text,
  kind          text not null check (kind in
                  ('view','search','cart_add','cart_remove','wishlist','checkout_start','payment_failed','checkout_error')),
  product_slug  text check (char_length(product_slug) <= 120),
  query         text check (char_length(query) <= 120),
  meta          jsonb,
  created_at    timestamptz not null default now()
);
create index if not exists activity_events_time_idx on activity_events(created_at desc);
create index if not exists activity_events_user_idx on activity_events(user_id, created_at desc);

-- ───────────── 5. Push subscriptions and the notification log ─────────────
create table if not exists push_subscriptions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references auth.users(id) on delete set null,
  endpoint    text unique not null,
  p256dh      text not null,
  auth        text not null,
  topics      text[] not null default '{rates,new,offers}',
  created_at  timestamptz not null default now()
);
create table if not exists notifications (
  id             uuid primary key default gen_random_uuid(),
  kind           text not null,                -- gold_rate | new_product | new_collection | custom
  title          text not null,
  body           text not null,
  url            text,
  audience       jsonb not null default '{}'::jsonb,
  channels       text[] not null default '{}',
  sent_push      int not null default 0,
  sent_whatsapp  int not null default 0,
  created_by     uuid references auth.users(id) on delete set null,
  created_at     timestamptz not null default now()
);

-- ───────────── 6. Store returns ─────────────
create table if not exists return_requests (
  id              uuid primary key default gen_random_uuid(),
  order_id        uuid not null references orders(id) on delete cascade,
  user_id         uuid not null references auth.users(id) on delete cascade,
  store_id        uuid references stores(id) on delete set null,
  store_name      text not null,
  order_item_ids  uuid[] not null default '{}',
  reason          text,
  status          text not null default 'requested'
                  check (status in ('requested','approved','rejected','received','refunded')),
  admin_note      text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index if not exists return_requests_order_idx on return_requests(order_id);

-- ───────────── Security ─────────────
alter table product_charges           enable row level security;
alter table profiles                  enable row level security;
alter table wishlist_items            enable row level security;
alter table wishlist_collections      enable row level security;
alter table wishlist_collection_items enable row level security;
alter table activity_events           enable row level security;
alter table push_subscriptions        enable row level security;
alter table notifications             enable row level security;
alter table return_requests           enable row level security;

do $$
declare p record;
begin
  for p in select policyname, tablename from pg_policies where schemaname = 'public' and tablename in (
    'product_charges','profiles','wishlist_items','wishlist_collections','wishlist_collection_items',
    'activity_events','push_subscriptions','notifications','return_requests') loop
    execute format('drop policy %I on %I', p.policyname, p.tablename);
  end loop;
end $$;

-- Everyone can read charges; only admins change them.
create policy "public read"  on product_charges for select using (true);
create policy "admin write"  on product_charges for all using (is_admin()) with check (is_admin());

-- A customer reads and edits only their own profile; admins can read all (customer care).
create policy "own or admin read" on profiles for select using (user_id = auth.uid() or is_admin());
create policy "own insert"        on profiles for insert with check (user_id = auth.uid());
create policy "own update"        on profiles for update using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "own wishlist"   on wishlist_items for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "admin reads wishlist" on wishlist_items for select using (is_admin());
create policy "own collections" on wishlist_collections for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "admin reads collections" on wishlist_collections for select using (is_admin());
create policy "own collection items" on wishlist_collection_items for all
  using (exists (select 1 from wishlist_collections c where c.id = collection_id and c.user_id = auth.uid()))
  with check (exists (select 1 from wishlist_collections c where c.id = collection_id and c.user_id = auth.uid()));

-- Anyone may add an event about themselves; only admins can read them.
create policy "add event"   on activity_events for insert with check (user_id is null or user_id = auth.uid());
create policy "admin reads events" on activity_events for select using (is_admin());

-- Subscriptions are written by the server only. Admins can read for support.
create policy "admin reads subscriptions" on push_subscriptions for select using (is_admin());
create policy "admin all notifications"   on notifications for all using (is_admin()) with check (is_admin());

-- Returns are created by the server (it checks the 7-day rule). Customers read their own.
create policy "own or admin returns" on return_requests for select using (user_id = auth.uid() or is_admin());
create policy "admin updates returns" on return_requests for update using (is_admin()) with check (is_admin());
