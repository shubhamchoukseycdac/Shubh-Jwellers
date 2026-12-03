import Link from "next/link";
import { inr, GST_PCT } from "@/lib/pricing";
import type { PriceBreakup as PB, Product } from "@/lib/types";

/**
 * A line-by-line bill, like Tanishq and BlueStone show: gold, making, then each diamond / stone / work
 * charge with the admin's reason, then GST and the total. Nothing is hidden inside "price".
 */
export default function PriceBreakup({ product, price, rate }: { product: Product; price: PB; rate: number }) {
  const rows: { k: string; hint: string; v: number; tag?: string }[] = [
    { k: "Gold", hint: `${product.weight_g} g × ${inr(rate)}/g · ${product.karat}K at today's rate`, v: price.goldValue },
    { k: "Making charges", hint: `${product.making_charge_pct}% of the gold value`, v: price.makingCharge },
    ...price.extras.map((x) => ({
      k: x.label, hint: x.note ?? "Added by the jeweller for this piece", v: x.amount,
      tag: x.kind === "diamond" ? "Diamond" : x.kind === "stone" ? "Stone" : x.kind === "work" ? "Work" : undefined,
    })),
  ];
  return (
    <div className="rounded-2xl border border-line bg-white p-5">
      <h2 className="font-serif text-xl font-semibold">Price breakup</h2>
      <p className="mt-0.5 text-xs text-muted">Every rupee, line by line. Gold follows the daily rate; other charges are fixed for this piece.</p>
      <dl className="mt-3 divide-y divide-line text-sm">
        {rows.map((r) => (
          <div key={r.k} className="flex items-baseline justify-between gap-4 py-2.5">
            <div className="min-w-0">
              <dt className="flex flex-wrap items-center gap-2 font-medium">
                {r.k}
                {r.tag && <span className="rounded-full bg-cream px-2 py-0.5 text-[11px] font-semibold text-maroon">{r.tag}</span>}
              </dt>
              <dd className="text-xs text-muted">{r.hint}</dd>
            </div>
            <dd className="shrink-0 font-medium tabular-nums">{inr(r.v)}</dd>
          </div>
        ))}
        <div className="flex items-baseline justify-between gap-4 py-2.5">
          <div>
            <dt className="font-medium">Sub total</dt>
          </div>
          <dd className="font-medium tabular-nums">{inr(price.subtotal)}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-4 py-2.5">
          <div>
            <dt className="font-medium">GST</dt>
            <dd className="text-xs text-muted">{GST_PCT}% on {inr(price.subtotal)}</dd>
          </div>
          <dd className="font-medium tabular-nums">{inr(price.gst)}</dd>
        </div>
        <div className="flex items-baseline justify-between pt-3">
          <dt className="font-semibold">Total payable</dt>
          <dd className="font-serif text-2xl font-bold text-maroon tabular-nums">{inr(price.total)}</dd>
        </div>
      </dl>
      <Link href="/gold-rate" className="mt-3 inline-block text-xs text-maroon underline underline-offset-2">
        See how the gold rate has moved →
      </Link>
    </div>
  );
}
