import { hasSupabase } from "@/lib/supabase";
import { checkoutConfigured, serviceClient, userFromRequest } from "@/lib/supabase-server";
import { quoteItems } from "@/lib/quote";
import { createRazorpayOrder } from "@/lib/razorpay";

const fail = (error: string, status: number) => Response.json({ error }, { status });

export async function POST(req: Request) {
  if (!hasSupabase || !checkoutConfigured)
    return fail("Checkout is not configured yet (Supabase secret key / Razorpay keys missing).", 503);

  const user = await userFromRequest(req);
  if (!user) return fail("Please sign in to continue.", 401);

  const body = await req.json().catch(() => null);
  const a = body?.address ?? {};
  const address = {
    name: String(a.name ?? "").trim(), phone: String(a.phone ?? "").replace(/\D/g, ""),
    line1: String(a.line1 ?? "").trim(), line2: String(a.line2 ?? "").trim(),
    city: String(a.city ?? "").trim(), state: String(a.state ?? "").trim(),
    pincode: String(a.pincode ?? "").trim(),
  };
  if (!address.name || !address.line1 || !address.city || !address.state) return fail("Please complete the address.", 400);
  if (!/^[6-9]\d{9}$/.test(address.phone)) return fail("Enter a valid 10-digit mobile number.", 400);
  if (!/^[1-9]\d{5}$/.test(address.pincode)) return fail("Enter a valid 6-digit pincode.", 400);

  // Price everything again on the server. The browser's numbers are never used.
  const quote = await quoteItems(Array.isArray(body?.slugs) ? body.slugs : []);
  if (quote.unavailable.length) return fail("Some items are no longer available. Please review your cart.", 409);
  if (!quote.items.length) return fail("Your cart is empty.", 400);

  const db = serviceClient();
  const { data: order, error } = await db
    .from("orders")
    .insert({ user_id: user.id, email: user.email, total: quote.total, address })
    .select("id")
    .single();
  if (error || !order) return fail("Could not create the order.", 500);

  const { error: itemsError } = await db.from("order_items").insert(
    quote.items.map((i) => ({
      order_id: order.id, product_id: i.product_id, name: i.name, karat: i.karat, weight_g: i.weight_g,
      making_charge_pct: i.making_charge_pct, rate_per_gram: i.rate_per_gram,
      gold_value: i.price.goldValue, making_charge: i.price.makingCharge,
      extras: i.price.extras, extras_total: i.price.extrasTotal, gst: i.price.gst, total: i.price.total,
      image_url: i.image,
    })),
  );
  if (itemsError) {
    await db.from("orders").delete().eq("id", order.id);
    return fail("Could not create the order.", 500);
  }

  try {
    const rzp = await createRazorpayOrder(quote.total, order.id.replace(/-/g, "").slice(0, 40));
    await db.from("orders").update({ razorpay_order_id: rzp.id }).eq("id", order.id);
    return Response.json({
      orderId: order.id, razorpayOrderId: rzp.id, amount: rzp.amount,
      keyId: process.env.RAZORPAY_KEY_ID, email: user.email, name: address.name, phone: address.phone,
    });
  } catch (e) {
    await db.from("orders").update({ status: "failed" }).eq("id", order.id);
    return fail(e instanceof Error ? e.message : "Payment could not be started.", 502);
  }
}
