-- Orders. Run AFTER schema.sql (needs is_admin() and products).

create table orders (
  id                   uuid primary key default gen_random_uuid(),
  user_id              uuid not null references auth.users(id),
  email                text,
  status               text not null default 'pending'
                       check (status in ('pending','paid','failed','shipped','delivered','cancelled')),
  total                bigint not null check (total > 0),          -- rupees, GST included
  razorpay_order_id    text unique,
  razorpay_payment_id  text,
  address              jsonb not null,                              -- snapshot of the delivery address
  created_at           timestamptz not null default now()
);
create index orders_user_idx on orders(user_id, created_at desc);

-- Price snapshot per item: later gold-rate changes never alter a past order.
create table order_items (
  id                 uuid primary key default gen_random_uuid(),
  order_id           uuid not null references orders(id) on delete cascade,
  product_id         uuid references products(id) on delete set null,
  name               text not null,
  karat              int  not null,
  weight_g           numeric(8,3) not null,
  making_charge_pct  numeric(5,2) not null,
  rate_per_gram      numeric(10,2) not null,
  gold_value         bigint not null,
  making_charge      bigint not null,
  gst                bigint not null,
  total              bigint not null,
  image_url          text
);
create index order_items_order_idx on order_items(order_id);

alter table orders      enable row level security;
alter table order_items enable row level security;

-- Customers can read ONLY their own orders. Admins can read and update all.
-- There is deliberately no INSERT policy: orders are created by the server
-- (using the secret key) after it has priced the cart itself, so a customer
-- can never create or edit an order, or mark one "paid", from the browser.
create policy "read own or admin orders" on orders
  for select using (user_id = auth.uid() or is_admin());
create policy "admin updates orders" on orders
  for update using (is_admin()) with check (is_admin());

create policy "read own or admin items" on order_items
  for select using (exists (
    select 1 from orders o where o.id = order_id and (o.user_id = auth.uid() or is_admin())
  ));
