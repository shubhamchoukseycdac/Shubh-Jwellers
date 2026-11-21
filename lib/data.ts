import { hasSupabase, supabase } from "./supabase";
import { priceOf } from "./pricing";
import {
  sampleGoldRates,
  sampleProducts,
  sampleSections,
  sampleTypes,
} from "./sample-data";
import type { GoldRates, JewelryType, Karat, Product, Section } from "./types";

/**
 * Data layer. With Supabase env vars set it reads from the database;
 * otherwise it serves the built-in sample data, so the UI works out of the box.
 */

export interface ProductFilters {
  section?: string;
  type?: string;
  karat?: Karat;
  q?: string;
  min?: number;
  max?: number;
  sort?: "featured" | "price-asc" | "price-desc" | "weight-desc";
}

export async function getGoldRates(): Promise<GoldRates> {
  if (!hasSupabase) return sampleGoldRates;
  const { data, error } = await supabase()
    .from("latest_gold_rates")
    .select("karat, rate_per_gram, rate_date");
  if (error || !data?.length) return sampleGoldRates;
  const rates = { ...sampleGoldRates.rates };
  let updated = "";
  for (const r of data) {
    rates[r.karat as Karat] = Number(r.rate_per_gram);
    if (r.rate_date > updated) updated = r.rate_date;
  }
  return { rates, updated_at: updated || sampleGoldRates.updated_at };
}

export async function getSections(): Promise<Section[]> {
  if (!hasSupabase) return sampleSections;
  const { data } = await supabase().from("sections").select("slug, name").order("sort_order");
  return data?.length ? (data as Section[]) : sampleSections;
}

export async function getTypes(): Promise<JewelryType[]> {
  if (!hasSupabase) return sampleTypes;
  const { data } = await supabase()
    .from("jewelry_types")
    .select("slug, name, sections(slug)")
    .order("sort_order");
  if (!data?.length) return sampleTypes;
  return data.map((t: any) => ({
    slug: t.slug,
    name: t.name,
    section_slug: t.sections?.slug ?? t.sections?.[0]?.slug,
  }));
}

const PRODUCT_SELECT =
  "id, slug, name, description, karat, weight_g, making_charge_pct, featured, in_stock, " +
  "sections(slug), jewelry_types(slug), product_images(url, sort_order)";

function mapRow(r: any): Product {
  const one = (x: any) => (Array.isArray(x) ? x[0] : x);
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    description: r.description ?? "",
    section_slug: one(r.sections)?.slug,
    type_slug: one(r.jewelry_types)?.slug,
    karat: r.karat,
    weight_g: Number(r.weight_g),
    making_charge_pct: Number(r.making_charge_pct),
    images: (r.product_images ?? [])
      .sort((a: any, b: any) => a.sort_order - b.sort_order)
      .map((i: any) => i.url),
    featured: r.featured,
    in_stock: r.in_stock,
  };
}

async function allProducts(): Promise<Product[]> {
  if (!hasSupabase) return sampleProducts;
  const { data, error } = await supabase().from("products").select(PRODUCT_SELECT).eq("active", true);
  if (error || !data) return sampleProducts;
  return data.map(mapRow);
}

export async function getProducts(f: ProductFilters = {}): Promise<Product[]> {
  const [all, gold] = await Promise.all([allProducts(), getGoldRates()]);
  const q = f.q?.trim().toLowerCase();
  let list = all.filter(
    (p) =>
      (!f.section || p.section_slug === f.section) &&
      (!f.type || p.type_slug === f.type) &&
      (!f.karat || p.karat === f.karat) &&
      (!q || p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)),
  );
  // Prices change daily with the gold rate, so price filters/sort run on the live total.
  const total = (p: Product) => priceOf(p, gold).total;
  if (f.min != null) list = list.filter((p) => total(p) >= f.min!);
  if (f.max != null) list = list.filter((p) => total(p) <= f.max!);
  switch (f.sort) {
    case "price-asc": list.sort((a, b) => total(a) - total(b)); break;
    case "price-desc": list.sort((a, b) => total(b) - total(a)); break;
    case "weight-desc": list.sort((a, b) => b.weight_g - a.weight_g); break;
    default: list.sort((a, b) => Number(b.featured) - Number(a.featured));
  }
  return list;
}

export async function getProduct(slug: string): Promise<Product | null> {
  return (await allProducts()).find((p) => p.slug === slug) ?? null;
}

export async function getRelated(p: Product, n = 4): Promise<Product[]> {
  return (await allProducts())
    .filter((x) => x.slug !== p.slug && (x.type_slug === p.type_slug || x.section_slug === p.section_slug))
    .sort((a, b) => Number(b.type_slug === p.type_slug) - Number(a.type_slug === p.type_slug))
    .slice(0, n);
}
