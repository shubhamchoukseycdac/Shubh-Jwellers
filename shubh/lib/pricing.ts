import type { GoldRates, PriceBreakup, Product, ProductCharge } from "./types";

export const GST_PCT = 3;

/**
 * price = weight × rate(karat)
 *       + making charge (% of gold value)
 *       + optional extras: diamond, stones, special work (fixed rupee amounts)
 *       + GST (3% of gold value + making + extras)
 *
 * Each line is rounded to whole rupees so the breakup always adds up.
 */
export function calculatePrice(
  weightG: number,
  ratePerGram: number,
  makingPct: number,
  extras: ProductCharge[] = [],
): PriceBreakup {
  const goldValue = Math.round(weightG * ratePerGram);
  const makingCharge = Math.round((goldValue * makingPct) / 100);
  const lines = extras.filter((x) => x.amount > 0).map((x) => ({ ...x, amount: Math.round(x.amount) }));
  const extrasTotal = lines.reduce((a, x) => a + x.amount, 0);
  const subtotal = goldValue + makingCharge + extrasTotal;
  const gst = Math.round((subtotal * GST_PCT) / 100);
  return { goldValue, makingCharge, extras: lines, extrasTotal, subtotal, gst, total: subtotal + gst };
}

export function priceOf(p: Product, gold: GoldRates): PriceBreakup {
  return calculatePrice(p.weight_g, gold.rates[p.karat], p.making_charge_pct, p.charges);
}

export const inr = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);
