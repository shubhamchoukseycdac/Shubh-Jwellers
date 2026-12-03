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

  // Each piece is unique: hide it so nobody else buys it.
  const { data: items } = await db.from("order_items").select("product_id").eq("order_id", orderId);
  const ids = (items ?? []).map((i) => i.product_id).filter((x): x is string => Boolean(x));
  if (ids.length) await db.from("products").update({ in_stock: false }).in("id", ids);

  revalidatePath("/", "layout"); // storefront shows "Out of stock" immediately
  return true;
}
