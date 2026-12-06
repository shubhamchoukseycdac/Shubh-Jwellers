// SERVER ONLY (uses the Supabase secret key through serviceClient).
import { revalidatePath } from "next/cache";
import { serviceClient } from "./supabase-server";

/**
 * Marks an order paid and takes the sold pieces off the shop.
 * Safe to call more than once for the same payment: only the first call changes anything,
 * so the browser confirmation and the Razorpay webhook can both run without clashing.
 * Returns true if this call did the update.
 */
export async function markOrderPaid(orderId: string, paymentId: string) {
  const db = serviceClient();

  const { data, error } = await db
    .from("orders")
    .update({ status: "paid", razorpay_payment_id: paymentId })
    .eq("id", orderId)
    .eq("status", "pending") // only a still-pending order can become paid
    .select("id");
  if (error) throw new Error(error.message);
  if (!data?.length) return false; // already processed

  // Take one unit off each sold product. Pieces with a stock quantity go out of stock when it reaches 0;
  // one-of-a-kind pieces (no quantity) go out of stock straight away so nobody else buys them.
  const { data: items } = await db.from("order_items").select("product_id").eq("order_id", orderId);
  const ids = (items ?? []).map((i) => i.product_id).filter((x): x is string => Boolean(x));
  if (ids.length) {
    const { error: stockErr } = await db.rpc("consume_stock", { ids });
    if (stockErr) await db.from("products").update({ in_stock: false }).in("id", ids); // SQL not run yet: old behaviour
  }

  revalidatePath("/", "layout"); // storefront shows "Out of stock" immediately
  return true;
}
