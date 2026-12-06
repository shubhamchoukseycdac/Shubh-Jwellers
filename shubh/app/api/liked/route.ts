import { getGoldRates, getProductsBySlugs, getStores } from "@/lib/data";
import { priceOf } from "@/lib/pricing";

// Small public lookup for the "Your selections await" popup: product cards for a few slugs, plus the stores.
export async function GET(req: Request) {
  const slugs = (new URL(req.url).searchParams.get("slugs") ?? "").split(",").map((s) => s.trim()).filter(Boolean).slice(0, 6);
  const [found, gold, stores] = await Promise.all([getProductsBySlugs(slugs), getGoldRates(), getStores()]);
  const items = slugs
    .map((s) => found.find((p) => p.slug === s))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .map((p) => ({ slug: p.slug, name: p.name, image: p.images[0] ?? null, price: priceOf(p, gold).total, in_stock: p.in_stock }));
  return Response.json({ items, stores }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } });
}
