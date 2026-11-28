import Link from "next/link";
import { inr, GST_PCT } from "@/lib/pricing";
import type { PriceBreakup as PB, Product } from "@/lib/types";

export default function PriceBreakup({ product, price, rate }: { product: Product; price: PB; rate: number }) {
  const rows: [string, string, string][] = [
    ["Gold value", `${product.weight_g} g × ${inr(rate)}/g (${product.karat}K)`, inr(price.goldValue)],
    ["Making charges", `${product.making_charge_pct}% of gold value`, inr(price.makingCharge)],
    ["GST", `${GST_PCT}% on ${inr(price.subtotal)}`, inr(price.gst)],
  ];
  return (
    <div className="rounded-2xl border border-line bg-white p-5">
      <h2 className="font-serif text-xl font-semibold">Price breakup</h2>
      <dl className="mt-3 divide-y divide-line text-sm">
        {rows.map(([k, hint, v]) => (
          <div key={k} className="flex items-baseline justify-between gap-4 py-2.5">
            <div>
              <dt className="font-medium">{k}</dt>
              <dd className="text-xs text-muted">{hint}</dd>
            </div>
            <dd className="font-medium tabular-nums">{v}</dd>
          </div>
        ))}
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
