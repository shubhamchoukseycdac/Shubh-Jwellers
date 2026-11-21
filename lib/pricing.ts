import type { GoldRates, PriceBreakup, Product } from "./types";

export const GST_PCT = 3;

/**
 * price = weight × rate(karat)
 *       + making charge (% of gold value)
 *       + GST (3% of gold value + making)
 *
 * Each line is rounded to whole rupees so the breakup always adds up.
 */
export function calculatePrice(
  weightG: number,
  ratePerGram: number,
  makingPct: number,
): PriceBreakup {
  const goldValue = Math.round(weightG * ratePerGram);
  const makingCharge = Math.round((goldValue * makingPct) / 100);
  const subtotal = goldValue + makingCharge;
  const gst = Math.round((subtotal * GST_PCT) / 100);
  return { goldValue, makingCharge, subtotal, gst, total: subtotal + gst };
}

export function priceOf(p: Product, gold: GoldRates): PriceBreakup {
  return calculatePrice(p.weight_g, gold.rates[p.karat], p.making_charge_pct);
}

export const inr = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);
