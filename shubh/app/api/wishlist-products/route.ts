import { getGoldRates, getProductsBySlugs, slimProduct } from "@/lib/data";

// Only the pieces a customer has saved, in card-sized form: one small database query, never the whole catalogue.
export async function GET(req: Request) {
  const slugs = (new URL(req.url).searchParams.get("slugs") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const [found, gold] = await Promise.all([getProductsBySlugs(slugs), getGoldRates()]);
  return Response.json({ products: found.map(slimProduct), gold }, { headers: { "Cache-Control": "private, max-age=30" } });
}
