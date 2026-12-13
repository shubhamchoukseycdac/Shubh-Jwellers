import { pushConfigured, sendPush } from "@/lib/notify-server";
import { adminFromRequest, serviceClient } from "@/lib/supabase-server";

const fail = (error: string, status = 400) => Response.json({ error }, { status });

/** Tells a customer, by push, when the shop ships or delivers their order. Admins only. */
export async function POST(req: Request) {
  if (!process.env.SUPABASE_SECRET_KEY) return fail("Server is not configured.", 503);
  if (!(await adminFromRequest(req))) return fail("Admins only.", 403);
  const b = await req.json().catch(() => null);
  const id = String(b?.orderId ?? ""), status = String(b?.status ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id) || !["shipped", "delivered"].includes(status)) return fail("Bad request.");
  if (!pushConfigured) return Response.json({ ok: true, sent: 0, note: "Push is not set up yet." });

  const db = serviceClient();
  const { data: order } = await db.from("orders").select("id, user_id").eq("id", id).maybeSingle();
  if (!order?.user_id) return Response.json({ ok: true, sent: 0, note: "This order has no signed-in customer." });
  const { data: subs } = await db.from("push_subscriptions").select("id, user_id, endpoint, p256dh, auth, topics").eq("user_id", order.user_id);
  const ref = `#${id.slice(0, 8).toUpperCase()}`;
  const m = status === "shipped"
    ? { title: "🚚 Your Shubh order is on its way!", body: `Order ${ref} has been shipped.\nWe'll tell you the moment it arrives.` }
    : { title: "🎁 Delivered! Time to sparkle ✨", body: `Order ${ref} has arrived.\nNot happy with it? You have 7 days to return it at our stores.` };
  const sent = await sendPush((subs ?? []) as any, { ...m, url: `/orders/${id}`, tag: `order-${id}` });
  return Response.json({ ok: true, sent });
}
