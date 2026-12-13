"use client";
import { useCallback, useEffect, useState } from "react";
import { revalidateSite } from "@/lib/admin";
import { inr } from "@/lib/pricing";
import { supabase } from "@/lib/supabase";
import { announceOrder } from "@/lib/announce";
import { toast } from "@/lib/toast";

const STATUSES = ["pending", "paid", "failed", "shipped", "delivered", "cancelled"];

export default function OrdersAdmin() {
  const [orders, setOrders] = useState<any[] | null>(null);
  const [filter, setFilter] = useState("all");
  const [error, setError] = useState("");
  const [imgs, setImgs] = useState<Record<string, string>>({}); // product id -> main photo

  const load = useCallback(async () => {
    const { data, error } = await supabase().from("orders")
      .select("id, status, total, email, address, created_at, delivered_at, razorpay_payment_id, order_items(id, product_id, name, karat, weight_g, total), return_requests(id, status, store_name, reason, admin_note, created_at, order_item_ids)")
      .order("created_at", { ascending: false }).limit(200);
    if (error) setError(error.message);
    setOrders(data ?? []);
    // main photo of every product in these orders (one extra query, no join needed)
    const ids = [...new Set((data ?? []).flatMap((o: any) => o.order_items.map((i: any) => i.product_id)).filter(Boolean))] as string[];
    if (ids.length) {
      const { data: pi } = await supabase().from("product_images").select("product_id, url, sort_order").in("product_id", ids).order("sort_order");
      const m: Record<string, string> = {};
      (pi ?? []).forEach((x: any) => { if (!m[x.product_id]) m[x.product_id] = x.url; });
      setImgs(m);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const setStatus = async (id: string, status: string) => {
    const order = orders?.find((o) => o.id === id);
    const patch: Record<string, unknown> = { status };
    if (status === "delivered" && !order?.delivered_at) patch.delivered_at = new Date().toISOString(); // starts the 7-day return window
    const { error } = await supabase().from("orders").update(patch).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success(`Order #${id.slice(0, 8).toUpperCase()} marked ${status}.`);
    if (status === "shipped" || status === "delivered") {
      void announceOrder(id, status).then((n) => n > 0 && toast.success("The customer was notified on their phone."));
    }

    // A cancelled sale: offer to put the pieces back on the shop
    if (status === "cancelled" && order?.status === "paid") {
      const ids = (order.order_items as any[]).map((i) => i.product_id).filter(Boolean);
      if (ids.length && confirm("Order cancelled. Put these pieces back in stock?")) {
        let { error: e2 } = await supabase().rpc("restore_stock", { ids });
        if (e2) ({ error: e2 } = await supabase().from("products").update({ in_stock: true }).in("id", ids)); // SQL not run yet
        if (e2) toast.error(e2.message);
        else { toast.success("Pieces are back in stock."); await revalidateSite(); }
      }
    }
    load();
  };

  const setReturn = async (id: string, patch: { status?: string; admin_note?: string }) => {
    const { error } = await supabase().from("return_requests").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Return updated.");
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
                <li key={k} className="flex items-center gap-3 py-1.5">
                  <span className="h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-line bg-cream">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {imgs[i.product_id] ? <img src={imgs[i.product_id]} alt={i.name} className="h-full w-full object-cover" /> : <span className="grid h-full w-full place-items-center text-[10px] text-muted">No photo</span>}
                  </span>
                  <span className="min-w-0 flex-1">{i.name} <span className="text-muted">· {i.karat}K · {Number(i.weight_g)} g</span></span>
                  <span className="tabular-nums">{inr(Number(i.total))}</span>
                </li>
              ))}
            </ul>
            <div className="mt-3 rounded-xl bg-cream p-3 text-xs leading-relaxed">
              <b>Deliver to:</b> {o.address.name}, {o.address.phone}<br />
              {o.address.line1}{o.address.line2 ? `, ${o.address.line2}` : ""}, {o.address.city}, {o.address.state} {o.address.pincode}
              {o.razorpay_payment_id && <><br /><b>Payment ID:</b> {o.razorpay_payment_id}</>}
            </div>
            {((o.return_requests ?? []) as any[]).map((r) => (
              <div key={r.id} className="mt-3 rounded-xl border border-amber-200 bg-amber-50/60 p-3 text-xs">
                <p className="font-semibold">Return requested · {r.store_name}</p>
                <p className="text-muted">{new Date(r.created_at).toLocaleDateString("en-IN")}{r.reason ? ` · “${r.reason}”` : ""}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <select className="field w-40" value={r.status} aria-label="Return status" onChange={(e) => setReturn(r.id, { status: e.target.value })}>
                    {["requested", "approved", "rejected", "received", "refunded"].map((x) => <option key={x}>{x}</option>)}
                  </select>
                  <input className="field min-w-[12rem] flex-1" placeholder="Note to the customer (optional)" defaultValue={r.admin_note ?? ""} onBlur={(e) => e.target.value !== (r.admin_note ?? "") && setReturn(r.id, { admin_note: e.target.value })} />
                </div>
              </div>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}
