"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import BrandLoader from "@/components/BrandLoader";
import { Trash2 } from "lucide-react";
import ProductArt from "@/components/ProductArt";
import { useCart } from "@/components/cart";
import { inr } from "@/lib/pricing";
import type { QuoteItem } from "@/lib/quote";
import type { Karat } from "@/lib/types";

interface Quote { items: QuoteItem[]; unavailable: string[]; total: number }

const CACHE = "shubh-cart-quote";

export default function CartPage() {
  const cart = useCart();
  const key = cart.slugs.join(",");
  const [fetched, setFetched] = useState<Quote | null>(null);
  const first = useRef(true);

  useEffect(() => {
    if (!cart.slugs.length) { setFetched({ items: [], unavailable: [], total: 0 }); return; }
    // Show the last prices straight away (they refresh in the background), so opening the cart is instant.
    if (first.current) {
      try { const c = JSON.parse(sessionStorage.getItem(CACHE) ?? "null"); if (c?.items) setFetched(c); } catch {}
    }
    // Removing an item never needs the server; only a newly added piece does.
    const known = first.current ? new Set<string>() : new Set([...(fetched?.items ?? []).map((i) => i.slug), ...(fetched?.unavailable ?? [])]);
    first.current = false;
    if (cart.slugs.every((s) => known.has(s))) return;
    let live = true;
    fetch("/api/cart/quote", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slugs: cart.slugs }),
    }).then((r) => r.json()).then((q) => {
      if (!live) return;
      setFetched(q);
      try { sessionStorage.setItem(CACHE, JSON.stringify(q)); } catch {}
    }).catch(() => live && setFetched((f) => f ?? { items: [], unavailable: [], total: 0 }));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // What is on screen always follows the cart immediately, even before the server answers.
  const quote = useMemo<Quote | null>(() => {
    if (!fetched) return null;
    const items = fetched.items.filter((i) => cart.slugs.includes(i.slug));
    return { items, unavailable: fetched.unavailable.filter((s) => cart.slugs.includes(s)), total: items.reduce((a, i) => a + i.price.total, 0) };
  }, [fetched, key]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!quote) return <BrandLoader label="Loading your cart" />;

  if (!cart.slugs.length)
    return (
      <div className="mx-auto max-w-md py-28 text-center">
        <h1 className="font-serif text-4xl font-bold text-maroon">Your cart is empty</h1>
        <Link href="/shop" className="mt-6 inline-block rounded-full bg-maroon px-7 py-3 text-sm text-ivory">Browse jewellery</Link>
      </div>
    );

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="font-serif text-4xl font-bold text-maroon">Your cart</h1>

      {quote.unavailable.length > 0 && (
        <div role="alert" className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
          {quote.unavailable.length} item(s) are no longer available.{" "}
          <button className="underline" onClick={() => quote.unavailable.forEach(cart.remove)}>Remove them</button>
        </div>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.6fr_1fr]">
        <ul className="space-y-4">
          {quote.items.map((i) => (
            <li key={i.slug} className="flex gap-4 rounded-2xl border border-line bg-white p-4">
              <Link href={`/product/${i.slug}`} className="h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-line">
                {i.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={i.image} alt={i.name} className="h-full w-full object-cover" />
                ) : (
                  <ProductArt type={i.type_slug} karat={i.karat as Karat} id={`cart-${i.slug}`} className="h-full w-full" />
                )}
              </Link>
              <div className="flex-1">
                <Link href={`/product/${i.slug}`} className="font-serif text-xl font-semibold hover:text-maroon">{i.name}</Link>
                <p className="text-xs text-muted">{i.karat}K · {i.weight_g} g · making {i.making_charge_pct}%</p>
                <p className="mt-2 font-semibold tabular-nums">{inr(i.price.total)}</p>
              </div>
              <button aria-label={`Remove ${i.name}`} onClick={() => cart.remove(i.slug)} className="self-start p-1 text-muted hover:text-red-700">
                <Trash2 size={18} />
              </button>
            </li>
          ))}
        </ul>

        <aside className="h-fit rounded-3xl border border-line bg-white p-6 lg:sticky lg:top-28">
          <h2 className="font-serif text-2xl font-semibold">Summary</h2>
          <dl className="mt-3 space-y-1.5 text-sm tabular-nums">
            <Row k="Gold value" v={inr(quote.items.reduce((a, i) => a + i.price.goldValue, 0))} />
            <Row k="Making charges" v={inr(quote.items.reduce((a, i) => a + i.price.makingCharge, 0))} />
            {quote.items.some((i) => i.price.extrasTotal > 0) && (
              <Row k="Diamond, stones & other work" v={inr(quote.items.reduce((a, i) => a + i.price.extrasTotal, 0))} />
            )}
            <Row k="GST (3%)" v={inr(quote.items.reduce((a, i) => a + i.price.gst, 0))} />
            <div className="flex justify-between border-t border-line pt-3 text-base font-semibold text-maroon">
              <dt>Total</dt><dd className="font-serif text-2xl">{inr(quote.total)}</dd>
            </div>
          </dl>
          <p className="mt-2 text-xs text-muted">Priced at today&apos;s gold rate. The final price is confirmed at payment.</p>
          <Link href="/checkout" aria-disabled={!quote.items.length}
            className="gold-btn mt-5 block rounded-full py-3 text-center text-sm font-semibold text-maroon-dark">
            Proceed to checkout
          </Link>
        </aside>
      </div>
    </div>
  );
}

const Row = ({ k, v }: { k: string; v: string }) => (
  <div className="flex justify-between"><dt className="text-muted">{k}</dt><dd>{v}</dd></div>
);
