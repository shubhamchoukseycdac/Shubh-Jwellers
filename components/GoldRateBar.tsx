import Link from "next/link";
import { ArrowDown, ArrowUp, ChevronRight } from "lucide-react";
import { KARATS, type GoldRates } from "@/lib/types";
import { inr } from "@/lib/pricing";

/** Today's rates with a green/red arrow against the previous rate. Clicking opens the history page. */
export default function GoldRateBar({ gold }: { gold: GoldRates }) {
  const date = new Date(gold.updated_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  return (
    <Link
      href="/gold-rate"
      aria-label="Open gold rate history and chart"
      className="group block bg-maroon-dark text-[12px] text-ivory/90 transition hover:bg-[#3a0a19]"
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-5 gap-y-1 px-4 py-2">
        <span className="font-medium tracking-wide text-gold-light">Gold rate · {date}</span>
        {KARATS.map((k) => {
          const prev = gold.prev?.[k];
          const diff = prev ? gold.rates[k] - prev : 0;
          return (
            <span key={k} className="inline-flex items-center gap-1 tabular-nums">
              <b className="font-semibold">{k}K</b> {inr(gold.rates[k])}/g
              {diff !== 0 && (
                <span className={`inline-flex items-center ${diff > 0 ? "text-emerald-300" : "text-rose-300"}`}>
                  {diff > 0 ? <ArrowUp size={12} /> : <ArrowDown size={12} />}
                  {inr(Math.abs(diff))}
                </span>
              )}
            </span>
          );
        })}
        <span className="inline-flex items-center text-gold-light group-hover:underline">
          View trend <ChevronRight size={13} />
        </span>
      </div>
    </Link>
  );
}
