"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { inr } from "@/lib/pricing";
import { hasSupabase, supabase } from "@/lib/supabase";

const LABEL: Record<string, string> = {
  pending: "Awaiting payment", paid: "Paid", failed: "Payment failed",
  shipped: "Shipped", delivered: "Delivered", cancelled: "Cancelled",
};

export default function OrdersPage() {
  const [orders, setOrders] = useState<any[] | null>(null);
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [justPaid, setJustPaid] = useState(false);

  useEffect(() => {
    setJustPaid(new URLSearchParams(window.location.search).get("paid") === "1");
    if (!hasSupabase) return setSignedIn(false);
    const sb = supabase();
    sb.auth.getSession().then(async ({ data }) => {
      setSignedIn(Boolean(data.session));
      if (!data.session) return;
      const { data: rows } = await sb.from("orders")
        .select("id, status, total, created_at, order_items(name, karat, weight_g, total)")
        .order("created_at", { ascending: false });
      setOrders(rows ?? []);
    });
  }, []);

  if (signedIn === null) return <p className="py-32 text-center text-muted">Loading…</p>;
  if (!signedIn)
    return (
      <div className="mx-auto max-w-md py-28 text-center">
        <h1 className="font-serif text-4xl font-bold text-maroon">Your orders</h1>
        <Link href="/login?next=/orders" className="mt-6 inline-block rounded-full bg-maroon px-7 py-3 text-sm text-ivory">Sign in</Link>
      </div>
    );

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-4xl font-bold text-maroon">Your orders</h1>
        <button className="btn-ghost" onClick={() => supabase().auth.signOut().then(() => (window.location.href = "/"))}>Sign out</button>
      </div>
      {justPaid && (
        <p role="status" className="mt-5 rounded-xl bg-green-50 p-4 text-sm text-green-900">
          Thank you! Your payment was received and your order is confirmed.
        </p>
      )}
      <div className="mt-6 space-y-4">
        {orders === null && <p className="text-muted">Loading orders…</p>}
        {orders?.length === 0 && <p className="text-muted">No orders yet. <Link href="/shop" className="underline">Start shopping</Link></p>}
        {orders?.map((o) => (
          <section key={o.id} className="rounded-2xl border border-line bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="text-muted">#{o.id.slice(0, 8).toUpperCase()} · {new Date(o.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>
              <span className="rounded-full bg-cream px-3 py-1 text-xs font-semibold">{LABEL[o.status] ?? o.status}</span>
            </div>
            <ul className="mt-3 divide-y divide-line text-sm">
              {o.order_items.map((i: any, k: number) => (
                <li key={k} className="flex justify-between py-2">
                  <span>{i.name} <span className="text-muted">· {i.karat}K · {Number(i.weight_g)} g</span></span>
                  <span className="tabular-nums">{inr(Number(i.total))}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-right font-semibold tabular-nums">Total {inr(Number(o.total))}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
