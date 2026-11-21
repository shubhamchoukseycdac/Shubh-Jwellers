import { checkoutConfigured, serviceClient, userFromRequest } from "@/lib/supabase-server";
import { verifyPaymentSignature } from "@/lib/razorpay";
import { markOrderPaid } from "@/lib/orders";

const fail = (error: string, status: number) => Response.json({ error }, { status });

export async function POST(req: Request) {
  if (!checkoutConfigured) return fail("Checkout is not configured.", 503);
  const user = await userFromRequest(req);
  if (!user) return fail("Please sign in.", 401);

  const b = await req.json().catch(() => null);
  const { razorpay_order_id: oid, razorpay_payment_id: pid, razorpay_signature: sig } = b ?? {};
  if (!oid || !pid || !sig) return fail("Missing payment details.", 400);

  // Proof that Razorpay (not the browser) confirmed this payment
  if (!verifyPaymentSignature(oid, pid, sig, process.env.RAZORPAY_KEY_SECRET!))
    return fail("Payment verification failed.", 400);

  const db = serviceClient();
  const { data: order } = await db
    .from("orders").select("id, status").eq("razorpay_order_id", oid).eq("user_id", user.id).maybeSingle();
  if (!order) return fail("Order not found.", 404);

  try {
    await markOrderPaid(order.id, pid); // no-op if the webhook already did it
  } catch {
    return fail("Could not update the order.", 500);
  }
  return Response.json({ ok: true, orderId: order.id });
}
