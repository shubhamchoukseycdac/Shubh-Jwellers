"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight, Gem } from "lucide-react";
import BrandLoader from "@/components/BrandLoader";
import Breadcrumbs from "@/components/Breadcrumbs";
import { deliveryLabel, fmtDate, paymentLabel, STEPS, stepOf, TONE } from "@/lib/order-ui";
import { inr } from "@/lib/pricing";
import { useUser } from "@/lib/session";
import { supabase } from "@/lib/supabase";

export default function OrdersPage() {
  const user = useUser();
  const [orders, setOrders] = useState<any[] | null>(null);
  const [error, setError] = useState("");
  const [justPaid, setJustPaid] = useState(false);

  useEffect(() => { setJustPaid(new URLSearchParams(window.location.search).get("paid") === "1"); }, []);
  useEffect(() => {
    if (!user) return;
    supabase().from("orders")
      .select("id, status, total, created_at, order_items(id, name, karat, weight_g, total, image_url), return_requests(id, status)")
      .order("created_at", { ascending: false })
      .then(({ data, error }: any) => { if (error) setError(error.message); setOrders((data ?? []) as any[]); });
  }, [user]);

  if (user === undefined) return <BrandLoader />;
  if (!user)
    return (
      <div className="mx-auto max-w-md py-28 text-center">
        <h1 className="font-serif text-4xl font-bold text-maroon">Your orders</h1>
        <Link href="/login?next=/orders" className="mt-6 inline-block rounded-full bg-maroon px-7 py-3 text-sm text-ivory">Sign in</Link>
      </div>
    );

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 md:py-10">
      <Breadcrumbs items={[{ label: "My account", href: "/account" }, { label: "My orders" }]} />
      <h1 className="font-serif text-3xl font-bold text-maroon md:text-4xl">Your orders</h1>
      {justPaid && (
        <p role="status" className="mt-5 rounded-xl bg-green-50 p-4 text-sm text-green-900">Thank you! Your payment was received and your order is confirmed.</p>
      )}
      {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      <div className="mt-6 space-y-4">
        {orders === null && <BrandLoader label="Loading your orders" />}
        {orders?.length === 0 && <p className="text-muted">No orders yet. <Link href="/shop" className="underline">Start shopping</Link></p>}
        {orders?.map((o) => {
          const items = (o.order_items ?? []) as any[];
          const first = items[0];
          const pay = paymentLabel(o.status);
          const step = stepOf(o.status);
          const ret = (o.return_requests ?? []) as any[];
          return (
            <Link key={o.id} href={`/orders/${o.id}`} className="block rounded-2xl border border-line bg-white p-4 transition hover:border-gold hover:shadow-md md:p-5">
              <div className="flex gap-4">
                <div className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-xl border border-line bg-cream md:h-24 md:w-24">
                  {first?.image_url
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={first.image_url} alt="" className="h-full w-full object-cover" />
                    : <Gem className="text-gold" size={30} />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <p className="truncate font-serif text-xl font-semibold">{first?.name ?? "Order"}{items.length > 1 ? <span className="text-sm font-normal text-muted"> +{items.length - 1} more</span> : null}</p>
                    <p className="font-semibold tabular-nums">{inr(Number(o.total))}</p>
                  </div>
                  <p className="mt-0.5 text-xs text-muted">Order #{String(o.id).slice(0, 8).toUpperCase()} · {fmtDate(o.created_at)}</p>
                  <div className="mt-2 flex flex-wrap gap-2 text-xs font-semibold">
                    <span className={`rounded-full px-2.5 py-1 ${TONE[pay.tone]}`}>{pay.text}</span>
                    <span className="rounded-full bg-cream px-2.5 py-1">{deliveryLabel(o.status)}</span>
                    {ret.length > 0 && <span className="rounded-full bg-amber-50 px-2.5 py-1 text-amber-900">Return {ret[0].status}</span>}
                  </div>
                </div>
                <ChevronRight className="hidden self-center text-muted sm:block" size={20} />
              </div>
              {step >= 0 && (
                <ol className="mt-4 grid grid-cols-4 gap-1.5" aria-label="Order progress">
                  {STEPS.map((s, i) => (
                    <li key={s} className="text-center">
                      <span className={`block h-1.5 rounded-full ${i <= step ? "bg-maroon" : "bg-line"}`} />
                      <span className={`mt-1 block text-[11px] ${i <= step ? "font-medium text-maroon" : "text-muted"}`}>{s}</span>
                    </li>
                  ))}
                </ol>
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
