-- Starter data. Run after schema.sql.
insert into sections (slug, name, sort_order) values ('women','Women',1), ('men','Men',2);

insert into jewelry_types (section_id, slug, name, sort_order)
select s.id, t.slug, t.name, t.o from sections s
join (values
  ('women','necklaces','Necklaces',1), ('women','earrings','Earrings',2),
  ('women','rings','Rings',3),         ('women','bangles','Bangles',4),
  ('men','chains','Chains',1),         ('men','men-rings','Rings',2),
  ('men','bracelets','Bracelets',3),   ('men','pendants','Pendants',4)
) as t(sec, slug, name, o) on t.sec = s.slug;

-- Today's gold rate per gram (admin updates this once a day)
insert into gold_rates (karat, rate_per_gram) values
  (24, 14290), (22, 13100), (20, 11910), (18, 10720);

-- Example product (your worked example: 22K, 20 g, 10% making -> ₹2,96,846)
insert into products (slug, name, description, section_id, type_id, karat, weight_g, making_charge_pct, featured)
select 'royal-temple-necklace', 'Royal Temple Necklace',
       'A heritage temple-work necklace with hand-finished motifs.',
       s.id, t.id, 22, 20, 10, true
from sections s join jewelry_types t on t.section_id = s.id
where s.slug = 'women' and t.slug = 'necklaces';
