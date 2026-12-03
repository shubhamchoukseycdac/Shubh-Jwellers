import { serviceClient } from "@/lib/supabase-server";
import { verifyWebhookSignature } from "@/lib/razorpay";
import { markOrderPaid } from "@/lib/orders";
import { notifyAdmins } from "@/lib/notify-server";

// Razorpay calls this URL itself when a payment succeeds, even if the customer
// closed the tab before our own confirmation ran.
// Dashboard setup: Settings > Webhooks > Add. URL: https://YOURSITE/api/razorpay/webhook
// Events: payment.captured, order.paid and payment.failed. Secret: the same value as RAZORPAY_WEBHOOK_SECRET.
export async function POST(req: Request) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return Response.json({ error: "webhook not configured" }, { status: 503 });

  const raw = await req.text(); // the signature covers the exact raw text
  const sig = req.headers.get("x-razorpay-signature") ?? "";
  if (!verifyWebhookSignature(raw, sig, secret)) return Response.json({ error: "bad signature" }, { status: 400 });

  let event: any;
  try { event = JSON.parse(raw); } catch { return Response.json({ error: "bad json" }, { status: 400 }); }

  if (event.event === "payment.captured" || event.event === "order.paid") {
    const payment = event.payload?.payment?.entity;
    const razorpayOrderId: string | undefined = payment?.order_id ?? event.payload?.order?.entity?.id;
    const paymentId: string | undefined = payment?.id;
    if (razorpayOrderId && paymentId) {
      const { data: order } = await serviceClient()
        .from("orders").select("id").eq("razorpay_order_id", razorpayOrderId).maybeSingle();
      if (order) {
        try { await markOrderPaid(order.id, paymentId); }
        catch { return Response.json({ error: "retry" }, { status: 500 }); } // Razorpay will retry later
      }
    }
  }
  if (event.event === "payment.failed") {
    const payment = event.payload?.payment?.entity;
    if (payment?.order_id) {
      const db = serviceClient();
      const { data: order } = await db.from("orders").select("id, user_id").eq("razorpay_order_id", payment.order_id).maybeSingle();
      const o = order as any;
      if (o) {
        const message = String(payment.error_description ?? "Payment failed").slice(0, 300);
        await db.from("activity_events").insert({ kind: "payment_failed", user_id: o.user_id, meta: { message, stage: "webhook", order_id: o.id, payment_id: payment.id } });
        await notifyAdmins("Payment failed", `Order #${String(o.id).slice(0, 8).toUpperCase()}: ${message}`, "/admin/activity");
      }
    }
  }
  return Response.json({ ok: true }); // always 200 for events we do not act on
}
