import { BadgeCheck, Gem, RotateCcw, Scale, Store } from "lucide-react";

const ITEMS = [
  [BadgeCheck, "BIS hallmarked gold"],
  [Scale, "Priced at today's gold rate"],
  [Gem, "Honest price breakup"],
  [RotateCcw, "7-day returns at our stores"],
  [Store, "Visit a Shubh store near you"],
] as const;

/** A slow gold ribbon of promises under the banner. */
export default function TrustRibbon() {
  const row = ITEMS.map(([Icon, t]) => (
    <span key={t} className="flex shrink-0 items-center gap-2.5 px-7 text-[13px] font-medium tracking-wide text-gold-light">
      <Icon size={16} strokeWidth={1.6} /> {t} <span aria-hidden className="ml-7 text-gold/60">&#9670;</span>
    </span>
  ));
  return (
    <div className="ribbon overflow-hidden bg-maroon-dark py-2.5" role="marquee" aria-label="Why shop with Shubh">
      <div className="ribbon-track">{row}{row}</div>
    </div>
  );
}
