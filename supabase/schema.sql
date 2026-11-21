-- Aurum Jewellers: Supabase schema
-- Run in Supabase Dashboard -> SQL Editor.

create extension if not exists "pgcrypto";

-- ───────────── Catalogue structure ─────────────
create table sections (            -- Women, Men, Kids ...
  id          uuid primary key default gen_random_uuid(),
  slug        text unique not null,
  name        text not null,
  sort_order  int  not null default 0
);

create table jewelry_types (       -- Necklaces, Rings ... (belongs to a section)
  id          uuid primary key default gen_random_uuid(),
  section_id  uuid not null references sections(id) on delete cascade,
  slug        text unique not null,
  name        text not null,
  sort_order  int  not null default 0
);

-- ───────────── Products ─────────────
-- NOTE: price is NOT stored. It is calculated from weight, karat, the day's
-- gold rate and making charge, so it updates automatically each day.
create table products (
  id                 uuid primary key default gen_random_uuid(),
  slug               text unique not null,
  name               text not null,
  description        text,
  section_id         uuid not null references sections(id),
  type_id            uuid not null references jewelry_types(id),
  karat              int  not null check (karat in (24, 22, 20, 18)),
  weight_g           numeric(8,3) not null check (weight_g > 0),
  making_charge_pct  numeric(5,2) not null default 10 check (making_charge_pct >= 0),
  featured           boolean not null default false,
  in_stock           boolean not null default true,
  active             boolean not null default true,
  created_at         timestamptz not null default now()
);
create index products_section_idx on products(section_id);
create index products_type_idx    on products(type_id);
create index products_karat_idx   on products(karat);

create table product_images (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid not null references products(id) on delete cascade,
  url         text not null,           -- public URL from Storage bucket "jewelry"
  sort_order  int  not null default 0
);
create index product_images_product_idx on product_images(product_id);

-- ───────────── Daily gold rate ─────────────
create table gold_rates (
  id             uuid primary key default gen_random_uuid(),
  rate_date      date not null default current_date,
  karat          int  not null check (karat in (24, 22, 20, 18)),
  rate_per_gram  numeric(10,2) not null check (rate_per_gram > 0),
  unique (rate_date, karat)            -- one row per karat per day; keeps history
);

-- Latest rate for each karat
create view latest_gold_rates as
select distinct on (karat) karat, rate_per_gram, rate_date
from gold_rates
order by karat, rate_date desc;

-- Optional: ready-made price in SQL (same formula as lib/pricing.ts)
create view product_prices as
select p.id,
       round(p.weight_g * r.rate_per_gram)                                   as gold_value,
       round(round(p.weight_g * r.rate_per_gram) * p.making_charge_pct / 100) as making_charge,
       round((round(p.weight_g * r.rate_per_gram)
              + round(round(p.weight_g * r.rate_per_gram) * p.making_charge_pct / 100)) * 0.03) as gst,
       round(p.weight_g * r.rate_per_gram)
         + round(round(p.weight_g * r.rate_per_gram) * p.making_charge_pct / 100)
         + round((round(p.weight_g * r.rate_per_gram)
              + round(round(p.weight_g * r.rate_per_gram) * p.making_charge_pct / 100)) * 0.03) as total
from products p
join latest_gold_rates r on r.karat = p.karat;

-- ───────────── Admins & security ─────────────
create table admins (user_id uuid primary key references auth.users(id) on delete cascade);

create function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from admins where user_id = auth.uid());
$$;

alter table sections       enable row level security;
alter table jewelry_types  enable row level security;
alter table products       enable row level security;
alter table product_images enable row level security;
alter table gold_rates     enable row level security;
alter table admins         enable row level security;

-- Everyone can read the catalogue; only admins can change it.
do $$
declare t text;
begin
  foreach t in array array['sections','jewelry_types','products','product_images','gold_rates'] loop
    execute format('create policy "public read" on %I for select using (true)', t);
    execute format('create policy "admin write" on %I for all using (is_admin()) with check (is_admin())', t);
  end loop;
end $$;

create policy "admin reads admins" on admins for select using (is_admin());

-- ───────────── Image storage ─────────────
insert into storage.buckets (id, name, public) values ('jewelry', 'jewelry', true)
on conflict do nothing;

create policy "public read jewelry images" on storage.objects
  for select using (bucket_id = 'jewelry');
create policy "admin upload jewelry images" on storage.objects
  for all using (bucket_id = 'jewelry' and is_admin())
  with check (bucket_id = 'jewelry' and is_admin());

-- After creating your admin user in Authentication, make them an admin:
--   insert into admins (user_id) values ('<your-user-uuid>');
