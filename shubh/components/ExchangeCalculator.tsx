"use client";
import { useState } from "react";
import { inr } from "@/lib/pricing";
import { KARATS, type Karat } from "@/lib/types";

export default function ExchangeCalculator({ rates }: { rates: Record<Karat, number> }) {
  const [weight, setWeight] = useState("10");
  const [karat, setKarat] = useState<Karat>(22);
  const w = Number(weight);
  const ok = w > 0 && w < 5000;
  const value = ok ? Math.round(w * rates[karat]) : 0;
  return (
    <div className="rounded-3xl border border-line bg-white p-6 shadow-sm sm:p-8">
      <h3 className="font-serif text-3xl font-bold text-maroon">Estimate your old gold</h3>
      <p className="mt-1 text-sm text-muted">Weight × today&apos;s rate. A quick guide before you visit.</p>
      <div className="mt-5 grid grid-cols-2 gap-3">
        <label className="block text-sm font-medium">Weight (grams)
          <input className="field mt-1" type="number" min="0" step="0.01" inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} />
        </label>
        <label className="block text-sm font-medium">Purity
          <select className="field mt-1" value={karat} onChange={(e) => setKarat(Number(e.target.value) as Karat)}>
            {KARATS.map((k) => <option key={k} value={k}>{k}K</option>)}
          </select>
        </label>
      </div>
      <div className="mt-5 rounded-2xl bg-cream p-5 text-center" aria-live="polite">
        <p className="text-xs uppercase tracking-widest text-muted">Estimated gold value</p>
        <p className="font-serif text-5xl font-bold tabular-nums text-maroon">{ok ? inr(value) : "–"}</p>
        <p className="mt-1 text-xs text-muted">{karat}K at {inr(rates[karat])} per gram</p>
      </div>
      <p className="mt-3 text-xs text-muted">The final value is confirmed after the in-store purity test and weighing.</p>
    </div>
  );
}
