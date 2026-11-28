"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Minus } from "lucide-react";
import { inr } from "@/lib/pricing";
import { KARATS, type GoldDay, type Karat } from "@/lib/types";

const RANGES = [
  { id: "1W", label: "1 Week", days: 7 },
  { id: "1M", label: "1 Month", days: 30 },
  { id: "1Y", label: "1 Year", days: 365 },
] as const;
type RangeId = (typeof RANGES)[number]["id"];

const UP = "#16a34a";   // green: the rate went up
const DOWN = "#dc2626"; // red: the rate came down

// dates are plain YYYY-MM-DD; format them in UTC so server and browser always agree
const fmt = (iso: string, o: Intl.DateTimeFormatOptions) =>
  new Date(iso + "T12:00:00Z").toLocaleDateString("en-IN", { timeZone: "UTC", ...o });
const pct = (a: number, b: number) => (b ? ((a - b) / b) * 100 : 0);
const num = (n: number) => Math.round(n).toLocaleString("en-IN");

function Change({ now, before, big = false }: { now: number; before: number; big?: boolean }) {
  const d = now - before;
  if (!d) return <span className="inline-flex items-center gap-1 text-muted"><Minus size={14} /> No change</span>;
  const up = d > 0;
  return (
    <span className={`inline-flex items-center gap-1 font-medium tabular-nums ${up ? "text-emerald-700" : "text-rose-700"} ${big ? "text-base" : "text-sm"}`}>
      {up ? <ArrowUp size={big ? 18 : 14} /> : <ArrowDown size={big ? 18 : 14} />}
      {inr(Math.abs(d))} ({up ? "+" : "−"}{Math.abs(pct(now, before)).toFixed(2)}%)
    </span>
  );
}

export default function GoldRateExplorer({ history }: { history: GoldDay[] }) {
  const [karat, setKarat] = useState<Karat>(22);
  const [range, setRange] = useState<RangeId>("1M");
  const [hover, setHover] = useState<number | null>(null);
  const [shown, setShown] = useState(15);
  const [width, setWidth] = useState(800);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(280, Math.floor(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const days = RANGES.find((r) => r.id === range)!.days;
  const series = useMemo(() => history.map((d) => ({ date: d.date, v: d.rates[karat] })), [history, karat]);
  const pts = useMemo(() => series.slice(-(days + 1)), [series, days]); // first point is only the base for day-1's change
  const n = pts.length;
  const first = pts[0];
  const last = pts[n - 1];
  const up = last.v >= first.v;
  const color = up ? UP : DOWN;

  const hi = Math.max(...pts.map((p) => p.v));
  const lo = Math.min(...pts.map((p) => p.v));
  const hiP = pts.find((p) => p.v === hi)!;
  const loP = pts.find((p) => p.v === lo)!;

  // chart geometry, in real pixels so the text stays readable on phones
  const H = width < 520 ? 240 : 320;
  const pad = { l: 52, r: 14, t: 14, b: 30 };
  const span = hi - lo || hi * 0.01;
  const yMin = lo - span * 0.1;
  const yMax = hi + span * 0.1;
  const x = (i: number) => pad.l + (n < 2 ? 0 : (i / (n - 1)) * (width - pad.l - pad.r));
  const y = (v: number) => pad.t + (1 - (v - yMin) / (yMax - yMin)) * (H - pad.t - pad.b);
  const line = pts.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p.v).toFixed(1)}`).join(" ");
  const area = `${line} L${x(n - 1).toFixed(1)} ${H - pad.b} L${x(0).toFixed(1)} ${H - pad.b} Z`;
  const ticks = [0, 1, 2, 3].map((k) => yMin + ((yMax - yMin) * k) / 3);
  const xLabels = n > 2 ? [0, Math.floor((n - 1) / 2), n - 1] : [0, n - 1];
  const dateOpts: Intl.DateTimeFormatOptions = range === "1Y" ? { month: "short", year: "2-digit" } : { day: "numeric", month: "short" };

  const at = hover ?? n - 1;
  const cur = pts[at];
  const before = at > 0 ? pts[at - 1] : null;

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - r.left;
    const i = Math.round(((px - pad.l) / (width - pad.l - pad.r)) * (n - 1));
    setHover(Math.max(0, Math.min(n - 1, i)));
  };

  const rows = useMemo(() => {
    const out: { date: string; v: number; prev: number }[] = [];
    for (let j = n - 1; j >= 1; j--) out.push({ date: pts[j].date, v: pts[j].v, prev: pts[j - 1].v });
    return out;
  }, [pts, n]);

  const today = history[history.length - 1];
  const yesterday = history[history.length - 2];

  return (
    <div>
      {/* today's rate per karat; click one to chart it */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4" role="tablist" aria-label="Choose karat">
        {KARATS.map((k) => (
          <button key={k} role="tab" aria-selected={karat === k} onClick={() => { setKarat(k); setShown(15); }}
            className={`rounded-2xl border p-4 text-left transition ${karat === k ? "border-maroon bg-white shadow-lg ring-1 ring-maroon" : "border-line bg-white hover:border-gold"}`}>
            <p className="text-xs font-semibold uppercase tracking-widest text-muted">{k}K gold</p>
            <p className="mt-1 font-serif text-2xl font-bold tabular-nums sm:text-3xl">{inr(today.rates[k])}<span className="text-xs font-normal text-muted">/g</span></p>
            <div className="mt-1">{yesterday ? <Change now={today.rates[k]} before={yesterday.rates[k]} /> : null}</div>
          </button>
        ))}
      </div>

      {/* range + chart */}
      <section className="mt-8 rounded-3xl border border-line bg-white p-4 sm:p-6" aria-label={`${karat}K gold rate chart`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm text-muted">{karat}K · {fmt(cur.date, { day: "numeric", month: "short", year: "numeric" })}</p>
            <p className="font-serif text-4xl font-bold tabular-nums">{inr(cur.v)}<span className="text-base font-normal text-muted"> per gram</span></p>
            <div className="mt-1 h-6">{before && <Change now={cur.v} before={before.v} big />}</div>
          </div>
          <div className="inline-flex rounded-full border border-line bg-cream p-1" role="tablist" aria-label="Time range">
            {RANGES.map((r) => (
              <button key={r.id} role="tab" aria-selected={range === r.id} onClick={() => { setRange(r.id); setShown(15); setHover(null); }}
                className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${range === r.id ? "bg-maroon text-ivory shadow" : "hover:text-maroon"}`}>
                {r.id}
              </button>
            ))}
          </div>
        </div>

        <div ref={box} className="relative mt-4 w-full select-none">
          <svg width={width} height={H} role="img" aria-label={`Line chart of the ${karat}K gold rate over ${RANGES.find((r) => r.id === range)!.label}`}
            onPointerMove={onMove} onPointerLeave={() => setHover(null)} className="touch-pan-y">
            <defs>
              <linearGradient id={`fill-${range}-${karat}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={color} stopOpacity=".22" />
                <stop offset="1" stopColor={color} stopOpacity="0" />
              </linearGradient>
            </defs>
            {ticks.map((t, k) => (
              <g key={k}>
                <line x1={pad.l} x2={width - pad.r} y1={y(t)} y2={y(t)} stroke="#e6d9c6" strokeDasharray="3 4" />
                <text x={pad.l - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="#7a6a66">{num(t)}</text>
              </g>
            ))}
            <path d={area} fill={`url(#fill-${range}-${karat})`} />
            <path d={line} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
            {xLabels.map((i, k) => (
              <text key={i} x={x(i)} y={H - 8} fontSize="11" fill="#7a6a66"
                textAnchor={k === 0 ? "start" : k === xLabels.length - 1 ? "end" : "middle"}>{fmt(pts[i].date, dateOpts)}</text>
            ))}
            {hover !== null && (
              <g>
                <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={H - pad.b} stroke="#2a1a1d" strokeOpacity=".25" />
                <circle cx={x(hover)} cy={y(pts[hover].v)} r="5.5" fill="#fff" stroke={color} strokeWidth="3" />
              </g>
            )}
            {hover === null && <circle cx={x(n - 1)} cy={y(last.v)} r="5" fill={color} />}
          </svg>
          {hover !== null && (
            <div className="pointer-events-none absolute top-1 rounded-xl bg-ink px-3 py-2 text-xs text-ivory shadow-xl"
              style={{ left: x(hover), transform: `translateX(${hover < n * 0.18 ? "0%" : hover > n * 0.82 ? "-100%" : "-50%"})` }}>
              <p className="text-ivory/70">{fmt(cur.date, { day: "numeric", month: "short", year: "numeric" })}</p>
              <p className="font-semibold tabular-nums">{inr(cur.v)}/g</p>
            </div>
          )}
        </div>

        <dl className="mt-2 grid grid-cols-3 gap-3 text-sm">
          <div className="rounded-xl bg-cream p-3">
            <dt className="text-xs text-muted">Change over {range}</dt>
            <dd className="mt-0.5"><Change now={last.v} before={first.v} /></dd>
          </div>
          <div className="rounded-xl bg-cream p-3">
            <dt className="text-xs text-muted">Highest</dt>
            <dd className="font-semibold tabular-nums">{inr(hi)}</dd>
            <dd className="text-[11px] text-muted">{fmt(hiP.date, { day: "numeric", month: "short" })}</dd>
          </div>
          <div className="rounded-xl bg-cream p-3">
            <dt className="text-xs text-muted">Lowest</dt>
            <dd className="font-semibold tabular-nums">{inr(lo)}</dd>
            <dd className="text-[11px] text-muted">{fmt(loP.date, { day: "numeric", month: "short" })}</dd>
          </div>
        </dl>
      </section>

      {/* day-by-day table */}
      <section className="mt-8" aria-label="Daily gold rates">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 className="font-serif text-3xl font-bold text-maroon">Day by day · {karat}K</h2>
          <p className="flex items-center gap-4 text-xs text-muted">
            <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Rate went up</span>
            <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-rose-500" /> Rate came down</span>
          </p>
        </div>
        <div className="mt-3 overflow-hidden rounded-2xl border border-line bg-white">
          <table className="w-full text-sm tabular-nums">
            <thead className="bg-cream text-left text-xs uppercase tracking-wider text-muted">
              <tr><th className="p-3">Date</th><th className="p-3">Rate / g</th><th className="p-3 text-right">Change</th></tr>
            </thead>
            <tbody>
              {rows.slice(0, shown).map((r) => {
                const d = r.v - r.prev;
                const tone = d > 0 ? "border-emerald-500 bg-emerald-50/60" : d < 0 ? "border-rose-500 bg-rose-50/60" : "border-line";
                return (
                  <tr key={r.date} className={`border-l-4 border-t border-t-line ${tone}`}>
                    <td className="p-3">{fmt(r.date, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</td>
                    <td className="p-3 font-medium">{inr(r.v)}</td>
                    <td className="p-3 text-right"><Change now={r.v} before={r.prev} /></td>
                  </tr>
                );
              })}
              {!rows.length && <tr><td colSpan={3} className="p-6 text-center text-muted">Not enough history yet.</td></tr>}
            </tbody>
          </table>
        </div>
        {shown < rows.length && (
          <div className="mt-4 text-center">
            <button className="btn-ghost" onClick={() => setShown((s) => s + 30)}>Show more days ({rows.length - shown} left)</button>
          </div>
        )}
      </section>
    </div>
  );
}
