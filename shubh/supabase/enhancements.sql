-- Shubh enhancements: banners, collections, home sections, stores, category images, gold history.
-- Run in the Supabase SQL editor AFTER schema.sql and orders.sql. Safe to run again.

-- ───────────── Category images ─────────────
alter table jewelry_types add column if not exists image_url text;
alter table sections      add column if not exists image_url text;

-- ───────────── Collections (a themed set of products, with its own landing page) ─────────────
create table if not exists collections (
  id           uuid primary key default gen_random_uuid(),
  slug         text unique not null,
  name         text not null,
  description  text,
  image_url    text,
  active       boolean not null default true,
  sort_order   int not null default 0,
  created_at   timestamptz not null default now()
);
create table if not exists collection_products (
  collection_id uuid not null references collections(id) on delete cascade,
  product_id    uuid not null references products(id)    on delete cascade,
  sort_order    int not null default 0,
  primary key (collection_id, product_id)
);

-- ───────────── Banners (the rotating hero at the top of the home page) ─────────────
-- Clicking a banner goes to: a collection, a jewellery type, a section, a page, or any URL.
create table if not exists banners (
  id                uuid primary key default gen_random_uuid(),
  title             text,
  subtitle          text,
  cta_label         text,
  image_url         text,                 -- desktop image, recommended 1920 x 720
  mobile_image_url  text,                 -- phone image, recommended 1200 x 900
  link_type         text not null default 'page'
                    check (link_type in ('collection','type','section','page','url')),
  link_value        text not null default '/shop',
  active            boolean not null default true,
  sort_order        int not null default 0,
  created_at        timestamptz not null default now()
);

-- ───────────── Home sections (Trending Now, New Arrivals ...) ─────────────
-- kind: 'products'    = pieces the admin picks
--       'new'         = automatically the newest pieces
--       'collections' = cards for the active collections
create table if not exists home_sections (
  id          uuid primary key default gen_random_uuid(),
  slug        text unique not null,
  heading     text not null,
  subheading  text,
  kind        text not null default 'products' check (kind in ('products','new','collections')),
  active      boolean not null default true,
  sort_order  int not null default 0
);
create table if not exists home_section_products (
  section_id  uuid not null references home_sections(id) on delete cascade,
  product_id  uuid not null references products(id)      on delete cascade,
  sort_order  int not null default 0,
  primary key (section_id, product_id)
);

-- ───────────── Stores (gold exchange page) ─────────────
create table if not exists stores (
  id          uuid primary key default gen_random_uuid(),
  city        text not null,
  name        text not null,
  address     text,
  phone       text,
  active      boolean not null default true,
  sort_order  int not null default 0
);

-- ───────────── One row per day with all four rates (feeds the rate-history page) ─────────────
create or replace view gold_history as
select rate_date,
       max(rate_per_gram) filter (where karat = 24) as r24,
       max(rate_per_gram) filter (where karat = 22) as r22,
       max(rate_per_gram) filter (where karat = 20) as r20,
       max(rate_per_gram) filter (where karat = 18) as r18
from gold_rates
group by rate_date;

-- ───────────── Security: everyone reads, only admins write ─────────────
do $$
declare t text;
begin
  foreach t in array array['collections','collection_products','banners','home_sections','home_section_products','stores'] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists "public read" on %I', t);
    execute format('drop policy if exists "admin write" on %I', t);
    execute format('create policy "public read" on %I for select using (true)', t);
    execute format('create policy "admin write" on %I for all using (is_admin()) with check (is_admin())', t);
  end loop;
end $$;

-- ───────────── Starter content ─────────────
insert into home_sections (slug, heading, subheading, kind, sort_order) values
  ('trending',          'Trending Now',      'Jewelry pieces everyone''s eyeing right now.', 'products', 1),
  ('shubh-swarn',       'Shubh Swarn',       'A companion for every occasion',               'products', 2),
  ('shubh-collections', 'Shubh Collections', 'Explore our newly launched collection',        'collections', 3),
  ('new-arrivals',      'New Arrivals',      'New Arrivals Dropping Daily, Monday through Friday. Explore the Latest Launches Now!', 'new', 4)
on conflict (slug) do nothing;

-- Placeholder store details: edit these in Table editor > stores.
insert into stores (city, name, address, phone, sort_order)
select * from (values
  ('Jalgaon',   'Shubh Jewellers, Jalgaon',   'Main Road, Jalgaon, Maharashtra 425001',     '+91 00000 00000', 1),
  ('Burhanpur', 'Shubh Jewellers, Burhanpur', 'Main Market, Burhanpur, Madhya Pradesh 450331', '+91 00000 00000', 2),
  ('Khandwa',   'Shubh Jewellers, Khandwa',   'Main Market, Khandwa, Madhya Pradesh 450001', '+91 00000 00000', 3),
  ('Nashik',    'Shubh Jewellers, Nashik',    'Main Road, Nashik, Maharashtra 422001',      '+91 00000 00000', 4)
) v(city, name, address, phone, sort_order)
where not exists (select 1 from stores);
