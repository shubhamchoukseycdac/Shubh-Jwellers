/**
 * The Shubh "S" with a travelling highlight. Use `overlay` for a full-screen wait (page change) and the
 * default inline form for a section that is still fetching data. Pure CSS, so it works before JavaScript runs.
 */
export default function BrandLoader({
  overlay = false, label = "Loading", size = 64, className = "",
}: { overlay?: boolean; label?: string; size?: number; className?: string }) {
  const mark = (
    <div role="status" aria-live="polite" className={`flex flex-col items-center gap-4 ${className}`}>
      <div className="relative grid place-items-center" style={{ ["--sl-size" as string]: `${size}px` }}>
        <span className="sl-halo" aria-hidden />
        <span className="sl-mark" aria-hidden />
      </div>
      <span className="font-serif text-sm tracking-wide text-maroon">{label}…</span>
    </div>
  );
  if (!overlay) return <div className="grid min-h-[40vh] place-items-center py-16">{mark}</div>;
  return (
    <div className="sl-overlay pointer-events-none fixed inset-0 z-[99] grid place-items-center bg-ivory/80 backdrop-blur-[3px]">
      {mark}
    </div>
  );
}
