"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { MapPin } from "lucide-react";
import BrandLoader from "@/components/BrandLoader";
import Breadcrumbs from "@/components/Breadcrumbs";
import { deliveryLabel, fmtDate, paymentLabel, STEPS, stepOf, TONE } from "@/lib/order-ui";
import { inr } from "@/lib/pricing";
import { useUser } from "@/lib/session";
import { RETURN_DAYS, RETURN_POLICY } from "@/lib/site-config";
import { supabase } from "@/lib/supabase";

const RETURN_STEPS = [
  "Choose the piece and the Shubh store you will visit.",
  "We check the request and confirm it.",
  "Take the piece, its box, hallmark tag and invoice to that store.",
  "The store inspects it. Once approved, the refund goes to your original payment method.",
];

export default function OrderDetail() {
  const { id } = useParams() as { id: string };
  const user = useUser();
  const [o, setO] = useState<any | null | undefined>(undefined);
  const [stores, setStores] = useState<any[]>([]);
  const [pick, setPick] = useState<string[]>([]);
  const [store, setStore] = useState("");
  const [reason, setReason] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const sb = supabase();
    const [ord, st] = await Promise.all([
      sb.from("orders").select("*, order_items(*), return_requests(*)").eq("id", id).maybeSingle(),
      sb.from("stores").select("id, city, name, address, phone").eq("active", true).order("sort_order"),
    ]);
    setO((ord.data as any) ?? null);
    setStores((st.data ?? []) as any[]);
  }, [id]);
  useEffect(() => { if (user) void load(); }, [user, load]);

  if (user === undefined || (user && o === undefined)) return <BrandLoader />;
  if (!user)
    return (
      <div className="mx-auto max-w-md py-28 text-center">
        <h1 className="font-serif text-3xl font-bold text-maroon">Sign in to see this order</h1>
        <Link href={`/login?next=/orders/${id}`} className="mt-6 inline-block rounded-full bg-maroon px-7 py-3 text-sm text-ivory">Sign in</Link>
      </div>
    );
  if (!o)
    return (
      <div className="mx-auto max-w-md py-28 text-center">
        <h1 className="font-serif text-3xl font-bold text-maroon">Order not found</h1>
        <Link href="/orders" className="mt-4 inline-block underline">Back to your orders</Link>
      </div>
    );

  const items = (o.order_items ?? []) as any[];
  const returns = ((o.return_requests ?? []) as any[]).sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at));
  const pay = paymentLabel(o.status);
  const step = stepOf(o.status);
  const addr = o.address ?? {};
  const delivered = o.status === "delivered";
  const base = +new Date(o.delivered_at ?? o.created_at);
  const daysLeft = RETURN_DAYS - Math.floor((Date.now() - base) / 86_400_000);
  const taken = new Set(returns.filter((r) => r.status !== "rejected").flatMap((r) => r.order_item_ids as string[]));
  const returnable = items.filter((i) => !taken.has(i.id));
  const canReturn = delivered && daysLeft >= 0 && returnable.length > 0;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pick.length) return setMsg({ ok: false, text: "Choose at least one piece to return." });
    if (!store) return setMsg({ ok: false, text: "Choose the store you will visit." });
    setBusy(true); setMsg(null);
    const { data } = await supabase().auth.getSession();
    const res = await fetch("/api/returns", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token}` },
      body: JSON.stringify({ orderId: o.id, itemIds: pick, storeId: store, reason }),
    });
    const j = await res.json().catch(() => ({}));
    if (res.ok) { setMsg({ ok: true, text: "Return requested. We will confirm it shortly." }); setPick([]); setReason(""); await load(); }
    else setMsg({ ok: false, text: j.error ?? "Could not request the return." });
    setBusy(false);
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 md:py-10">
      <Breadcrumbs items={[{ label: "My orders", href: "/orders" }, { label: `Order #${String(o.id).slice(0, 8).toUpperCase()}` }]} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl font-bold text-maroon">Order #{String(o.id).slice(0, 8).toUpperCase()}</h1>
          <p className="text-sm text-muted">Placed on {fmtDate(o.created_at)}</p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs font-semibold">
          <span className={`rounded-full px-3 py-1.5 ${TONE[pay.tone]}`}>{pay.text}</span>
          <span className="rounded-full bg-cream px-3 py-1.5">{deliveryLabel(o.status)}</span>
        </div>
      </div>

      {step >= 0 && (
        <ol className="mt-5 grid grid-cols-4 gap-2 rounded-2xl border border-line bg-white p-4" aria-label="Order progress">
          {STEPS.map((s, i) => (
            <li key={s} className="text-center">
              <span className={`mx-auto grid h-7 w-7 place-items-center rounded-full text-xs font-semibold ${i <= step ? "bg-maroon text-gold-light" : "bg-line text-muted"}`}>{i + 1}</span>
              <span className={`mt-1 block text-xs ${i <= step ? "font-medium text-maroon" : "text-muted"}`}>{s}</span>
            </li>
          ))}
        </ol>
      )}

      <section className="mt-5 space-y-3">
        {items.map((i) => (
          <div key={i.id} className="rounded-2xl border border-line bg-white p-4">
            <div className="flex gap-3">
              <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-line bg-cream">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {i.image_url ? <img src={i.image_url} alt="" className="h-full w-full object-cover" /> : null}
              </div>
              <div className="flex-1">
                <p className="font-serif text-lg font-semibold">{i.name}</p>
                <p className="text-xs text-muted">{i.karat}K · {Number(i.weight_g)} g</p>
              </div>
              <p className="font-semibold tabular-nums">{inr(Number(i.total))}</p>
            </div>
            <dl className="mt-3 space-y-1 border-t border-line pt-3 text-xs tabular-nums">
              <Row k={`Gold (${Number(i.weight_g)} g × ${inr(Number(i.rate_per_gram))}/g)`} v={inr(Number(i.gold_value))} />
              <Row k={`Making charges (${Number(i.making_charge_pct)}%)`} v={inr(Number(i.making_charge))} />
              {((i.extras ?? []) as any[]).map((x, k) => <Row key={k} k={x.label + (x.note ? ` · ${x.note}` : "")} v={inr(Number(x.amount))} />)}
              <Row k="GST (3%)" v={inr(Number(i.gst))} />
            </dl>
          </div>
        ))}
        <p className="text-right text-lg font-semibold tabular-nums">Total paid {inr(Number(o.total))}</p>
      </section>

      <section className="mt-4 rounded-2xl border border-line bg-white p-4 text-sm">
        <h2 className="mb-1 font-serif text-lg font-semibold">Delivery address</h2>
        <p className="text-muted">{addr.name}, {addr.phone}<br />{addr.line1}{addr.line2 ? `, ${addr.line2}` : ""}, {addr.city}, {addr.state} {addr.pincode}</p>
      </section>

      <section className="mt-6 rounded-3xl border border-line bg-white p-5 md:p-6">
        <h2 className="font-serif text-2xl font-semibold text-maroon">Return to a Shubh store</h2>

        {returns.length > 0 && (
          <ul className="mt-3 space-y-2">
            {returns.map((r) => (
              <li key={r.id} className="rounded-xl bg-cream p-3 text-sm">
                <p className="font-medium">Return {r.status} · {r.store_name}</p>
                <p className="text-xs text-muted">Requested {fmtDate(r.created_at)}{r.admin_note ? ` · ${r.admin_note}` : ""}</p>
              </li>
            ))}
          </ul>
        )}

        {canReturn ? (
          <form onSubmit={submit} className="mt-4 space-y-4">
            <p className="rounded-xl bg-green-50 p-3 text-sm text-green-900">
              {daysLeft === 0 ? "Last day to return this order." : `${daysLeft} day${daysLeft === 1 ? "" : "s"} left to return.`}
            </p>
            <fieldset>
              <legend className="mb-2 text-sm font-medium">Which piece?</legend>
              <div className="space-y-2">
                {returnable.map((i) => (
                  <label key={i.id} className="flex items-center gap-3 rounded-xl border border-line p-3 text-sm">
                    <input type="checkbox" checked={pick.includes(i.id)} onChange={(e) => setPick(e.target.checked ? [...pick, i.id] : pick.filter((x) => x !== i.id))} />
                    {i.name} <span className="ml-auto tabular-nums text-muted">{inr(Number(i.total))}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend className="mb-2 text-sm font-medium">Which Shubh store will you visit?</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {stores.map((s) => (
                  <label key={s.id} className={`flex cursor-pointer gap-2.5 rounded-xl border p-3 text-sm ${store === s.id ? "border-maroon bg-cream" : "border-line"}`}>
                    <input type="radio" name="store" className="mt-1" checked={store === s.id} onChange={() => setStore(s.id)} />
                    <span><span className="flex items-center gap-1 font-medium"><MapPin size={14} className="text-gold" />{s.city}</span>
                      <span className="block text-xs text-muted">{s.address}{s.phone ? ` · ${s.phone}` : ""}</span></span>
                  </label>
                ))}
                {!stores.length && <p className="text-sm text-muted">Store list is not available right now. Please contact customer care.</p>}
              </div>
            </fieldset>
            <label className="block text-sm font-medium">Reason (optional)
              <textarea className="field mt-1" rows={2} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
            </label>
            {msg && <p role="status" className={`text-sm ${msg.ok ? "text-green-800" : "text-red-700"}`}>{msg.text}</p>}
            <button className="btn" disabled={busy}>{busy ? "Sending…" : "Request return"}</button>
          </form>
        ) : (
          <p className="mt-3 text-sm text-muted">
            {!delivered ? `Returns open once your order is delivered, and stay open for ${RETURN_DAYS} days.`
              : daysLeft < 0 ? `The ${RETURN_DAYS}-day return window for this order has ended.`
              : returnable.length === 0 ? "A return has been requested for every piece in this order." : ""}
          </p>
        )}
        {msg?.ok && !canReturn && <p role="status" className="mt-3 text-sm text-green-800">{msg.text}</p>}

        <details className="mt-5 text-sm">
          <summary className="cursor-pointer font-medium text-maroon">How returns work, and the conditions</summary>
          <ol className="mt-3 list-decimal space-y-1.5 pl-5">{RETURN_STEPS.map((s) => <li key={s}>{s}</li>)}</ol>
          <ul className="mt-3 space-y-1.5 text-muted">{RETURN_POLICY.conditions.map((c) => <li key={c}>• {c}</li>)}</ul>
          <p className="mt-3 rounded-xl bg-cream p-3 text-xs text-muted">{RETURN_POLICY.note}</p>
        </details>
      </section>
    </div>
  );
}

const Row = ({ k, v }: { k: string; v: string }) => <div className="flex justify-between gap-3"><dt className="text-muted">{k}</dt><dd>{v}</dd></div>;
