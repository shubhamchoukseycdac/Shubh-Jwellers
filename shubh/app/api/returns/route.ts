import { RETURN_DAYS } from "@/lib/site-config";
import { notifyAdmins } from "@/lib/notify-server";
import { serviceClient, userFromRequest } from "@/lib/supabase-server";

const fail = (error: string, status = 400) => Response.json({ error }, { status });

// Starts a store return. The 7-day rule is checked here, on the server, never in the browser.
export async function POST(req: Request) {
  const user = await userFromRequest(req);
  if (!user || !process.env.SUPABASE_SECRET_KEY) return fail("Please sign in.", 401);
  const b = await req.json().catch(() => null);
  const orderId = String(b?.orderId ?? "");
  const storeId = String(b?.storeId ?? "");
  const itemIds: string[] = Array.isArray(b?.itemIds) ? b.itemIds.map(String) : [];
  const reason = String(b?.reason ?? "").trim().slice(0, 500);
  if (!orderId || !storeId || !itemIds.length) return fail("Choose the item and the store.");

  const db = serviceClient();
  const { data: order } = await db.from("orders").select("id, user_id, status, created_at, delivered_at, order_items(id, name)").eq("id", orderId).maybeSingle();
  const o = order as any;
  if (!o || o.user_id !== user.id) return fail("Order not found.", 404);
  if (o.status !== "delivered") return fail("Returns open once the order is delivered.", 409);
  const since = new Date(o.delivered_at ?? o.created_at).getTime();
  if (Date.now() - since > RETURN_DAYS * 86_400_000) return fail(`The ${RETURN_DAYS}-day return window has ended for this order.`, 409);

  const valid = new Set((o.order_items as any[]).map((i) => String(i.id)));
  if (itemIds.some((i) => !valid.has(i))) return fail("Some items do not belong to this order.");
  const { data: existing } = await db.from("return_requests").select("order_item_ids, status").eq("order_id", orderId);
  const taken = new Set(((existing ?? []) as any[]).filter((r) => r.status !== "rejected").flatMap((r) => r.order_item_ids as string[]));
  if (itemIds.some((i) => taken.has(i))) return fail("A return has already been requested for this item.", 409);

  const { data: store } = await db.from("stores").select("id, name, city").eq("id", storeId).eq("active", true).maybeSingle();
  if (!store) return fail("Choose one of our stores.");
  const s = store as any;

  const { data: row, error } = await db.from("return_requests").insert({
    order_id: orderId, user_id: user.id, store_id: s.id, store_name: `${s.name}`, order_item_ids: itemIds, reason: reason || null,
  }).select("id").single();
  if (error || !row) return fail("Could not create the return.", 500);
  await notifyAdmins("New return request", `Order #${orderId.slice(0, 8).toUpperCase()} to ${s.city}`, "/admin/orders");
  return Response.json({ ok: true, id: (row as any).id });
}
