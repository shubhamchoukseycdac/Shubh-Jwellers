-- OPTIONAL, for demos and screenshots: fills the last 365 days with realistic made-up gold rates
-- so the rate-history chart has something to show. Today's row and any real rates are never overwritten.
-- Remove the made-up rows later with:  delete from gold_rates where rate_date < current_date;
insert into gold_rates (rate_date, karat, rate_per_gram)
select current_date - n, k,
       round(((11200 + (365 - n) * 8.4 + 190 * sin(n / 9.0)::float8 + (random() - 0.5) * 170) * k / 24.0)::numeric, 2)
from generate_series(1, 365) as n, unnest(array[24, 22, 20, 18]) as k
on conflict (rate_date, karat) do nothing;
