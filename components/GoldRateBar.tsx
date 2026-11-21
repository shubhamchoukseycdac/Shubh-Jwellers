import { KARATS, type GoldRates } from "@/lib/types";
import { inr } from "@/lib/pricing";

export default function GoldRateBar({ gold }: { gold: GoldRates }) {
  const date = new Date(gold.updated_at).toLocaleDateString("en-IN", {
    day: "numeric", month: "short", year: "numeric",
  });
  return (
    <div className="bg-maroon-dark text-[12px] text-ivory/90">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-6 gap-y-1 px-4 py-2">
        <span className="font-medium tracking-wide text-gold-light">Today&apos;s gold rate · {date}</span>
        {KARATS.map((k) => (
          <span key={k} className="tabular-nums">
            <b className="font-semibold">{k}K</b> {inr(gold.rates[k])}/g
          </span>
        ))}
      </div>
    </div>
  );
}
