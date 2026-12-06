-- Shubh enhancements 3: stock quantity, customer videos, safer category delete.
-- Safe to run more than once.

-- 1) Stock quantity. NULL = not tracked (a one-of-a-kind piece: it goes out of stock after one sale).
alter table products add column if not exists stock_qty integer check (stock_qty is null or stock_qty >= 0);

-- Takes one unit off each sold product. Reaching 0 marks it out of stock. Only the server may call it.
create or replace function consume_stock(ids uuid[]) returns void
language sql security definer set search_path = public as $$
  update products set
    stock_qty = case when stock_qty is null then null else greatest(stock_qty - 1, 0) end,
    in_stock  = case when stock_qty is null then false else (stock_qty - 1) > 0 end
  where id = any(ids);
$$;
revoke all on function consume_stock(uuid[]) from public, anon, authenticated;
grant execute on function consume_stock(uuid[]) to service_role;

-- Puts one unit back after a cancelled order. Admins only.
create or replace function restore_stock(ids uuid[]) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'admins only'; end if;
  update products set
    stock_qty = case when stock_qty is null then null else stock_qty + 1 end,
    in_stock  = true
  where id = any(ids);
end $$;
revoke all on function restore_stock(uuid[]) from public, anon;
grant execute on function restore_stock(uuid[]) to authenticated;

-- 2) Customer feedback videos (home page, bottom).
create table if not exists testimonial_videos (
  id            uuid primary key default gen_random_uuid(),
  title         text not null,
  customer_name text,
  video_url     text not null,
  poster_url    text,
  active        boolean not null default true,
  sort_order    int not null default 0,
  created_at    timestamptz not null default now()
);
alter table testimonial_videos enable row level security;
drop policy if exists "public read active" on testimonial_videos;
drop policy if exists "admin write" on testimonial_videos;
create policy "public read active" on testimonial_videos for select using (active or is_admin());
create policy "admin write" on testimonial_videos for all using (is_admin()) with check (is_admin());
