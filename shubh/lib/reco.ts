import type { JewelryType, Product } from "./types";

export interface Signals {
  viewed: { slug: string; type: string; t: number }[]; // newest first
  searches: string[];                                    // newest first
  liked: string[];                                       // product slugs
  carted: string[];
  interests: string[];                                   // jewellery type slugs from the profile
}

/**
 * Scores every piece against what the customer did: type of jewellery they looked at (recent views count more),
 * what they searched for, what they saved or put in the cart, and the interests on their profile.
 * Returns the best matches they have not already added to the cart.
 */
export function recommend(products: Product[], types: JewelryType[], s: Signals, limit = 8): Product[] {
  const bySlug = new Map(products.map((p) => [p.slug, p]));
  const typeScore = new Map<string, number>();
  const sectionScore = new Map<string, number>();
  const add = (m: Map<string, number>, k: string | undefined, v: number) => { if (k) m.set(k, (m.get(k) ?? 0) + v); };

  s.viewed.slice(0, 15).forEach((v, i) => {
    const p = bySlug.get(v.slug);
    const w = 3 * Math.pow(0.85, i); // newest view counts most
    add(typeScore, p?.type_slug ?? v.type, w);
    add(sectionScore, p?.section_slug, w / 3);
  });
  for (const slug of s.liked) { const p = bySlug.get(slug); add(typeScore, p?.type_slug, 4); add(sectionScore, p?.section_slug, 1); }
  for (const slug of s.carted) { const p = bySlug.get(slug); add(typeScore, p?.type_slug, 5); add(sectionScore, p?.section_slug, 1.5); }
  for (const t of s.interests) add(typeScore, t, 2.5);

  const terms = s.searches.slice(0, 8).map((q) => q.toLowerCase());
  const typeName = new Map(types.map((t) => [t.slug, t.name.toLowerCase()]));
  const hasSignal = typeScore.size > 0 || terms.length > 0;
  if (!hasSignal) return [];

  const seen = new Set(s.viewed.slice(0, 5).map((v) => v.slug));
  const score = (p: Product) => {
    let v = (typeScore.get(p.type_slug) ?? 0) + (sectionScore.get(p.section_slug) ?? 0);
    const hay = `${p.name} ${p.description} ${typeName.get(p.type_slug) ?? ""}`.toLowerCase();
    terms.forEach((q, i) => { if (hay.includes(q) || (typeName.get(p.type_slug) ?? "").includes(q) || q.includes((typeName.get(p.type_slug) ?? "~").replace(/s$/, ""))) v += 3 * Math.pow(0.85, i); });
    if (p.featured) v += 0.4;
    if (!p.in_stock) v -= 100;
    if (seen.has(p.slug)) v -= 0.5; // fresh pieces before ones just seen
    return v;
  };

  return products
    .filter((p) => !s.carted.includes(p.slug))
    .map((p) => ({ p, v: score(p) }))
    .filter((x) => x.v > 0.5)
    .sort((a, b) => b.v - a.v)
    .slice(0, limit)
    .map((x) => x.p);
}
