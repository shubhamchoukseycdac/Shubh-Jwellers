"use client";
import { useCallback, useEffect, useState } from "react";
import { revalidateSite } from "@/lib/admin";
import { inr } from "@/lib/pricing";
import { supabase } from "@/lib/supabase";

const STATUSES = ["pending", "paid", "failed", "shipped", "delivered", "cancelled"];

export default function OrdersAdmin() {
  const [orders, setOrders] = useState<any[] | null>(null);
  const [filter, setFilter] = useState("all");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const { data, error } = await supabase().from("orders")
      .select("id, status, total, email, address, created_at, razorpay_payment_id, order_items(product_id, name, karat, weight_g, total)")
      .order("created_at", { ascending: false }).limit(200);
    if (error) setError(error.message);
    setOrders(data ?? []);
  }, []);
  useEffect(() => { load(); }, [load]);

  const setStatus = async (id: string, status: string) => {
    const order = orders?.find((o) => o.id === id);
    const { error } = await supabase().from("orders").update({ status }).eq("id", id);
    if (error) return setError(error.message);

    // A cancelled sale: offer to put the pieces back on the shop
    if (status === "cancelled" && order?.status === "paid") {
      const ids = (order.order_items as any[]).map((i) => i.product_id).filter(Boolean);
      if (ids.length && confirm("Order cancelled. Put these pieces back in stock?")) {
        const { error: e2 } = await supabase().from("products").update({ in_stock: true }).in("id", ids);
        if (e2) setError(e2.message);
        else await revalidateSite();
      }
    }
    load();
  };

  const shown = (orders ?? []).filter((o) => filter === "all" || o.status === filter);

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-3xl font-bold text-maroon">Orders</h1>
        <select className="field w-44" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter by status">
          <option value="all">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      {error && <p role="alert" className="mb-3 rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      <div className="space-y-4">
        {orders === null && <p className="text-muted">Loading…</p>}
        {orders && !shown.length && <p className="rounded-2xl border border-dashed border-line p-10 text-center text-muted">No orders.</p>}
        {shown.map((o) => (
          <section key={o.id} className="rounded-2xl border border-line bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-sm">
                <p className="font-semibold">#{o.id.slice(0, 8).toUpperCase()} · {inr(Number(o.total))}</p>
                <p className="text-xs text-muted">{new Date(o.created_at).toLocaleString("en-IN")} · {o.email}</p>
              </div>
              <select className="field w-40" value={o.status} onChange={(e) => setStatus(o.id, e.target.value)} aria-label="Order status">
                {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <ul className="mt-3 text-sm">
              {o.order_items.map((i: any, k: number) => (
                <li key={k} className="flex justify-between py-1"><span>{i.name} <span className="text-muted">· {i.karat}K · {Number(i.weight_g)} g</span></span><span className="tabular-nums">{inr(Number(i.total))}</span></li>
              ))}
            </ul>
            <div className="mt-3 rounded-xl bg-cream p-3 text-xs leading-relaxed">
              <b>Deliver to:</b> {o.address.name}, {o.address.phone}<br />
              {o.address.line1}{o.address.line2 ? `, ${o.address.line2}` : ""}, {o.address.city}, {o.address.state} {o.address.pincode}
              {o.razorpay_payment_id && <><br /><b>Payment ID:</b> {o.razorpay_payment_id}</>}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
