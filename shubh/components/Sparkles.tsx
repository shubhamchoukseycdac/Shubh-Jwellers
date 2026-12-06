/** A few slow-twinkling gold sparkles; purely decorative. */
const SPOTS = [
  ["8%", "22%", 0], ["22%", "70%", 1.1], ["41%", "14%", 2.2], ["58%", "78%", .6], ["73%", "26%", 1.7], ["90%", "62%", 2.8], ["33%", "46%", 3.1],
] as const;
export default function Sparkles({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      {SPOTS.map(([l, t, d], i) => (
        <span key={i} className="sparkle" style={{ left: l, top: t, animationDelay: `${d}s`, width: 8 + (i % 3) * 4, height: 8 + (i % 3) * 4 }} />
      ))}
    </div>
  );
}
