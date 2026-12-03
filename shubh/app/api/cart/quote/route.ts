import { quoteItems } from "@/lib/quote";

export async function POST(req: Request) {
  const { slugs } = await req.json().catch(() => ({ slugs: [] }));
  if (!Array.isArray(slugs)) return Response.json({ error: "bad request" }, { status: 400 });
  return Response.json(await quoteItems(slugs.filter((s): s is string => typeof s === "string")));
}
