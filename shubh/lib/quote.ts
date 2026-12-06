import { getGoldRates, getProductsBySlugs } from "./data";
import { priceOf } from "./pricing";
import type { PriceBreakup } from "./types";

export interface QuoteItem {
  product_id: string;
  slug: string;
  type_slug: string;
  name: string;
  karat: number;
  weight_g: number;
  making_charge_pct: number;
  rate_per_gram: number;
  image: string | null;
  price: PriceBreakup;
}

/**
 * Prices a list of product slugs from the database at today's gold rate.
 * The browser only ever sends slugs; every rupee amount is computed here.
 */
export async function quoteItems(slugs: string[]) {
  const unique = [...new Set(slugs)].slice(0, 20);
  // one query for all items, in parallel with the gold rate (it used to be one round trip per item)
  const [gold, found] = await Promise.all([getGoldRates(), getProductsBySlugs(unique)]);
  const bySlug = new Map(found.map((p) => [p.slug, p]));
  const items: QuoteItem[] = [];
  const unavailable: string[] = [];
  for (const slug of unique) {
    const p = bySlug.get(slug);
    if (!p || !p.in_stock) { unavailable.push(slug); continue; }
    items.push({
      product_id: p.id, slug: p.slug, type_slug: p.type_slug, name: p.name, karat: p.karat, weight_g: p.weight_g,
      making_charge_pct: p.making_charge_pct, rate_per_gram: gold.rates[p.karat],
      image: p.images[0] ?? null, price: priceOf(p, gold),
    });
  }
  return { items, unavailable, total: items.reduce((a, i) => a + i.price.total, 0) };
}
