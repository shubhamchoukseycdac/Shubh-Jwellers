import { cache } from "react";
import { hasSupabase, supabase } from "./supabase";
import { priceOf } from "./pricing";
import {
  sampleBanners, sampleCollections, sampleGoldHistory, sampleGoldRates, sampleProducts,
  sampleSectionDefs, sampleSections, sampleStores, sampleTypes,
} from "./sample-data";
import type {
  Banner, Collection, GoldDay, GoldRates, HomeSection, JewelryType, Karat, Product, Section, Store, TestimonialVideo,
} from "./types";

/**
 * Data layer. With Supabase env vars set it reads from the database; otherwise (or if the database
 * cannot be reached) it serves the built-in sample data, so the UI always works.
 * Each loader is wrapped in React cache(): inside one page request the same query runs once.
 * On the server the underlying fetches are also cached for 5 minutes (see lib/supabase.ts).
 */

export interface ProductFilters {
  section?: string;
  type?: string;
  karat?: Karat;
  q?: string;
  min?: number;
  max?: number;
  sort?: "featured" | "price-asc" | "price-desc" | "weight-desc" | "newest";
}

const one = (x: any) => (Array.isArray(x) ? x[0] : x);

// ───────────── Gold rates ─────────────
const KEYS: [Karat, string][] = [[24, "r24"], [22, "r22"], [20, "r20"], [18, "r18"]];

export const getGoldRates = cache(async (): Promise<GoldRates> => {
  if (!hasSupabase) return sampleGoldRates;
  const { data, error } = await supabase()
    .from("gold_history").select("rate_date, r24, r22, r20, r18")
    .order("rate_date", { ascending: false }).limit(30);
  if (error || !data?.length) return sampleGoldRates;
  const rows = data as Record<string, any>[];
  const rates = { ...sampleGoldRates.rates };
  const prev: Partial<Record<Karat, number>> = {};
  let updated = "";
  for (const [k, col] of KEYS) {
    const vals = rows.filter((r) => r[col] != null);
    if (vals[0]) { rates[k] = Number(vals[0][col]); if (vals[0].rate_date > updated) updated = vals[0].rate_date; }
    if (vals[1]) prev[k] = Number(vals[1][col]);
  }
  return { rates, prev, updated_at: updated || sampleGoldRates.updated_at };
});

/** About a year of daily rates, oldest first, for the history chart. */
export const getGoldHistory = cache(async (): Promise<GoldDay[]> => {
  if (!hasSupabase) return sampleGoldHistory;
  const { data, error } = await supabase()
    .from("gold_history").select("rate_date, r24, r22, r20, r18")
    .order("rate_date", { ascending: false }).limit(400);
  if (error || !data?.length) return sampleGoldHistory;
  const days: GoldDay[] = [];
  let last = { ...sampleGoldRates.rates };
  for (const r of [...(data as Record<string, any>[])].reverse()) {
    const rates = {} as Record<Karat, number>;
    for (const [k, col] of KEYS) rates[k] = r[col] != null ? Number(r[col]) : last[k];
    last = rates;
    days.push({ date: r.rate_date, rates });
  }
  return days;
});

// ───────────── Categories ─────────────
export const getSections = cache(async (): Promise<Section[]> => {
  if (!hasSupabase) return sampleSections;
  const { data } = await supabase().from("sections").select("slug, name, image_url").order("sort_order");
  return data?.length ? (data as Section[]) : sampleSections;
});

export const getTypes = cache(async (): Promise<JewelryType[]> => {
  if (!hasSupabase) return sampleTypes;
  const { data } = await supabase()
    .from("jewelry_types").select("slug, name, image_url, sections(slug)").order("sort_order");
  if (!data?.length) return sampleTypes;
  return data.map((t: any) => ({
    slug: t.slug, name: t.name, image_url: t.image_url, section_slug: one(t.sections)?.slug,
  }));
});

// ───────────── Products ─────────────
const PRODUCT_SELECT =
  "id, slug, name, description, karat, weight_g, making_charge_pct, featured, in_stock, stock_qty, created_at, " +
  "sections(slug), jewelry_types(slug), product_images(url, sort_order), product_charges(id, kind, label, note, amount, sort_order)";

function mapRow(r: any): Product {
  return {
    id: r.id, slug: r.slug, name: r.name, description: r.description ?? "",
    section_slug: one(r.sections)?.slug, type_slug: one(r.jewelry_types)?.slug,
    karat: r.karat, weight_g: Number(r.weight_g), making_charge_pct: Number(r.making_charge_pct),
    charges: [...(r.product_charges ?? [])].sort((a: any, b: any) => a.sort_order - b.sort_order)
      .map((c: any) => ({ id: c.id, kind: c.kind, label: c.label, note: c.note ?? undefined, amount: Number(c.amount) })),
    images: [...(r.product_images ?? [])].sort((a: any, b: any) => a.sort_order - b.sort_order).map((i: any) => i.url),
    featured: r.featured, in_stock: r.in_stock, stock_qty: r.stock_qty ?? null, created_at: r.created_at,
  };
}

const allProducts = cache(async (): Promise<Product[]> => {
  if (!hasSupabase) return sampleProducts;
  let { data, error } = await supabase().from("products").select(PRODUCT_SELECT).eq("active", true);
  if (error && /stock_qty/.test(error.message)) {
    // enhancements3.sql has not been run yet: keep the store working without the quantity column
    ({ data, error } = await supabase().from("products").select(PRODUCT_SELECT.replace(" stock_qty,", "")).eq("active", true));
  }
  if (error || !data) return sampleProducts;
  return data.map(mapRow);
});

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
    case "newest": list.sort((a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? "")); break;
    default: list.sort((a, b) => Number(b.featured) - Number(a.featured));
  }
  return list;
}

export const getProduct = cache(async (slug: string): Promise<Product | null> => {
  if (!hasSupabase) return sampleProducts.find((p) => p.slug === slug) ?? null;
  const [p] = await getProductsBySlugs([slug]);
  return p ?? null;
});

/** Several products in ONE database round trip (the cart, wishlist and popups ask for a handful at a time). */
export async function getProductsBySlugs(slugs: string[]): Promise<Product[]> {
  const want = [...new Set(slugs)].slice(0, 80);
  if (!want.length) return [];
  if (!hasSupabase) return sampleProducts.filter((p) => want.includes(p.slug));
  let { data, error } = await supabase().from("products").select(PRODUCT_SELECT).in("slug", want).eq("active", true);
  if (error && /stock_qty/.test(error.message)) {
    ({ data, error } = await supabase().from("products").select(PRODUCT_SELECT.replace(" stock_qty,", "")).in("slug", want).eq("active", true));
  }
  if (error || !data) return sampleProducts.filter((p) => want.includes(p.slug));
  return data.map(mapRow);
}

export async function getProductSlugs(): Promise<string[]> {
  return (await allProducts()).map((p) => p.slug);
}

/** Card-sized copy of a product: two photos and no long text. Keeps pages that hand products to the browser light. */
export const slimProduct = (p: Product): Product => ({ ...p, description: "", images: p.images.slice(0, 2) });

/** A small, slimmed pool for "Recommended" rows: newest 120 pieces. */
export async function getRecommendPool(): Promise<Product[]> {
  return (await allProducts()).slice(0, 120).map(slimProduct);
}

/** Every active product, for the shop page that filters in the browser. */
export const getAllProducts = allProducts;

export async function getRelated(p: Product, n = 4): Promise<Product[]> {
  return (await allProducts())
    .filter((x) => x.slug !== p.slug && (x.type_slug === p.type_slug || x.section_slug === p.section_slug))
    .sort((a, b) => Number(b.type_slug === p.type_slug) - Number(a.type_slug === p.type_slug))
    .slice(0, n);
}

// ───────────── Collections ─────────────
export const getCollections = cache(async (): Promise<Collection[]> => {
  if (!hasSupabase) return sampleCollections;
  const { data, error } = await supabase()
    .from("collections")
    .select("id, slug, name, description, image_url, collection_products(product_id, sort_order)")
    .eq("active", true).order("sort_order");
  if (error || !data) return sampleCollections;
  return data.map((c: any) => ({
    id: c.id, slug: c.slug, name: c.name, description: c.description ?? "", image_url: c.image_url,
    product_ids: [...(c.collection_products ?? [])].sort((a: any, b: any) => a.sort_order - b.sort_order).map((x: any) => x.product_id),
  }));
});

export async function getCollection(slug: string): Promise<{ collection: Collection; products: Product[] } | null> {
  const [cols, all] = await Promise.all([getCollections(), allProducts()]);
  const collection = cols.find((c) => c.slug === slug);
  if (!collection) return null;
  const products = collection.product_ids.map((id) => all.find((p) => p.id === id)).filter((p): p is Product => Boolean(p));
  return { collection, products };
}

// ───────────── Home page ─────────────
export function resolveLink(type: string, value: string, types: JewelryType[]): string {
  switch (type) {
    case "collection": return `/collection/${value}`;
    case "type": {
      const t = types.find((x) => x.slug === value);
      return t ? `/shop?section=${t.section_slug}&type=${value}` : "/shop";
    }
    case "section": return `/shop?section=${value}`;
    case "page":
    case "url": return value || "/shop";
    default: return "/shop";
  }
}

export const getBanners = cache(async (): Promise<Banner[]> => {
  if (!hasSupabase) return sampleBanners;
  const [{ data, error }, types] = await Promise.all([
    supabase().from("banners").select("*").eq("active", true).order("sort_order"),
    getTypes(),
  ]);
  if (error || !data?.length) return sampleBanners;
  return data
    .filter((b: any) => b.image_url || b.title) // a banner needs a picture or at least a headline
    .map((b: any) => ({
      id: b.id, title: b.title ?? "", subtitle: b.subtitle ?? "", cta_label: b.cta_label ?? "",
      image_url: b.image_url, mobile_image_url: b.mobile_image_url,
      href: resolveLink(b.link_type, b.link_value, types),
    }));
});

export const getHomeSections = cache(async (): Promise<HomeSection[]> => {
  const [all, cols] = await Promise.all([allProducts(), getCollections()]);
  let defs: { id: string; slug: string; heading: string; subheading: string; kind: HomeSection["kind"]; ids: string[] }[];
  if (!hasSupabase) {
    defs = sampleSectionDefs.map((d) => ({ ...d, ids: d.slugs }));
  } else {
    const { data, error } = await supabase()
      .from("home_sections")
      .select("id, slug, heading, subheading, kind, home_section_products(product_id, sort_order)")
      .eq("active", true).order("sort_order");
    if (error || !data) defs = sampleSectionDefs.map((d) => ({ ...d, ids: d.slugs }));
    else defs = data.map((s: any) => ({
      id: s.id, slug: s.slug, heading: s.heading, subheading: s.subheading ?? "", kind: s.kind,
      ids: [...(s.home_section_products ?? [])].sort((a: any, b: any) => a.sort_order - b.sort_order).map((x: any) => x.product_id),
    }));
  }
  const byKey = (k: string) => all.find((p) => p.id === k || p.slug === k);
  const newest = [...all].sort((a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? ""));
  // A "pick your own" section the admin has not filled yet shows a rotating selection, so the home page is never bare.
  const fallback = (i: number) => {
    const base = [...all].sort((a, b) => Number(b.featured) - Number(a.featured));
    const off = base.length ? (i * 4) % base.length : 0;
    return [...base.slice(off), ...base.slice(0, off)].slice(0, 8);
  };
  return defs
    .map((d, i) => ({
      id: d.id, slug: d.slug, heading: d.heading, subheading: d.subheading, kind: d.kind,
      products: d.kind === "new" ? newest.slice(0, 8) : d.kind === "products" ? picked(d.ids, byKey, () => fallback(i)) : [],
      collections: d.kind === "collections" ? cols : [],
    }))
    // hide a section that has nothing to show yet
    .filter((s) => s.products.length > 0 || s.collections.length > 0);
});

function picked(ids: string[], byKey: (k: string) => Product | undefined, fb: () => Product[]): Product[] {
  const list = ids.map(byKey).filter((p): p is Product => Boolean(p));
  return list.length ? list : fb();
}

// ───────────── Stores ─────────────
export const getStores = cache(async (): Promise<Store[]> => {
  if (!hasSupabase) return sampleStores;
  const { data, error } = await supabase()
    .from("stores").select("id, city, name, address, phone").eq("active", true).order("sort_order");
  if (error || !data?.length) return sampleStores;
  return data.map((s: any) => ({ id: s.id, city: s.city, name: s.name, address: s.address ?? "", phone: s.phone ?? "" }));
});

// ───────────── Customer feedback videos ─────────────
export const getVideos = cache(async (): Promise<TestimonialVideo[]> => {
  if (!hasSupabase) return [];
  const { data, error } = await supabase()
    .from("testimonial_videos").select("id, title, customer_name, video_url, poster_url").eq("active", true).order("sort_order");
  if (error || !data) return []; // table missing (SQL not run yet) or empty: the section simply hides
  return data.map((v: any) => ({ id: v.id, title: v.title, customer_name: v.customer_name ?? "", video_url: v.video_url, poster_url: v.poster_url ?? null }));
});
