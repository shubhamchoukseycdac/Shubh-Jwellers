"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Bell, CalendarClock, Gift, Sparkles, TrendingUp, Truck, X } from "lucide-react";
import { enablePush, linkPushToAccount, pushSupported } from "@/lib/push";
import { useUser } from "@/lib/session";

const KEY = "shubh.notify.prompt";
const DAY = 86_400_000;
const SKIP = /^\/(admin|checkout|login|cart|orders)/;

type Memory = { n: number; until: number };
const read = (): Memory => {
  try { return JSON.parse(localStorage.getItem(KEY) || "") as Memory; } catch { return { n: 0, until: 0 }; }
};
const write = (m: Memory) => { try { localStorage.setItem(KEY, JSON.stringify(m)); } catch { /* private mode */ } };

const BENEFITS = [
  { icon: TrendingUp, title: "Daily gold rate", text: "Know the moment 22K and 24K move." },
  { icon: Gift, title: "Offers and festival deals", text: "Making-charge discounts before they end." },
  { icon: Sparkles, title: "New arrivals", text: "Be first to see fresh designs." },
  { icon: Truck, title: "Order and delivery updates", text: "Shipped, delivered, all on your phone." },
];

/** First-visit sheet that explains why alerts are useful, then asks the browser for permission only after a tap. */
export default function NotifyPrompt() {
  const path = usePathname() || "/";
  const user = useUser();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const linked = useRef(false);

  // A device that allowed alerts as a guest gets attached to the account once the customer signs in.
  useEffect(() => {
    if (!user || linked.current || !pushSupported() || Notification.permission !== "granted") return;
    linked.current = true;
    void linkPushToAccount();
  }, [user]);

  useEffect(() => {
    if (SKIP.test(path)) { setOpen(false); return; }
    if (!process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || !pushSupported() || Notification.permission !== "default") return;
    if (Date.now() < read().until) return;
    let alive = true;
    // Wait a few seconds, and never stack on top of another dialog or the privacy banner.
    const t = window.setTimeout(function check() {
      if (!alive) return;
      const busyUi = document.querySelector('[role="dialog"], [role="alertdialog"], [aria-label="Personalisation choice"]');
      if (busyUi) { window.setTimeout(check, 3000); return; }
      setOpen(true);
    }, 5000);
    return () => { alive = false; window.clearTimeout(t); };
  }, [path]);

  const later = () => {
    const m = read();
    const n = m.n + 1;
    write({ n, until: Date.now() + (n >= 2 ? 30 : 7) * DAY });
    setOpen(false);
  };

  const accept = async () => {
    setBusy(true);
    try {
      const r = await enablePush(["rates", "new", "offers"]);
      setMsg({ ok: r.ok, text: r.message });
      if (r.ok) { write({ n: 99, until: Date.now() + 3650 * DAY }); window.setTimeout(() => setOpen(false), 2200); }
      else if (Notification.permission === "denied") write({ n: 99, until: Date.now() + 3650 * DAY });
    } finally { setBusy(false); }
  };

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-labelledby="np-title">
      <button aria-label="Close" onClick={later} className="np-fade absolute inset-0 bg-black/45" />
      <div className="np-sheet relative w-full max-w-md overflow-hidden rounded-t-3xl bg-ivory shadow-2xl sm:rounded-3xl">
        <div className="relative bg-gradient-to-b from-[#fbf1d6] to-ivory px-6 pb-4 pt-7 text-center">
          <button onClick={later} aria-label="Not now" className="absolute right-3 top-3 rounded-full p-2 text-ink/50 hover:bg-black/5"><X size={18} /></button>
          <span className="np-bell mx-auto grid h-16 w-16 place-items-center rounded-full bg-gradient-to-br from-[#e9c46a] to-[#b8862b] text-white shadow-lg">
            <Bell size={28} />
          </span>
          <h2 id="np-title" className="mt-4 font-serif text-2xl leading-tight text-ink">Never miss a gold rate move</h2>
          <p className="mt-1.5 text-sm text-ink/65">Allow notifications and we&apos;ll keep you posted. You choose what you get, and you can turn it off any time.</p>
        </div>

        <ul className="space-y-3 px-6 pb-3 pt-2">
          {BENEFITS.map((b) => (
            <li key={b.title} className="flex items-start gap-3">
              <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#f6ead0] text-[#9a6f1e]"><b.icon size={18} /></span>
              <div><p className="text-sm font-medium text-ink">{b.title}</p><p className="text-xs text-ink/60">{b.text}</p></div>
            </li>
          ))}
        </ul>

        <div className="mx-6 mb-4 rounded-2xl border border-black/5 bg-white p-3 text-left shadow-sm">
          <p className="flex items-center gap-1.5 text-[11px] text-ink/50"><CalendarClock size={12} /> Shubh · today 10:30 am</p>
          <p className="mt-1 text-sm font-semibold text-ink">🔥 Gold is on fire today!</p>
          <p className="whitespace-pre-line text-xs leading-5 text-ink/70">{"22K · ₹13,100/g · ▲ ₹150\n24K · ₹14,290/g · ▲ ₹164"}</p>
        </div>

        {msg && <p role="status" className={`mx-6 mb-3 rounded-xl px-3 py-2 text-sm ${msg.ok ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-900"}`}>{msg.ok ? "🎉 " : ""}{msg.text}</p>}

        <div className="flex flex-col gap-2 px-6 pb-6">
          <button onClick={accept} disabled={busy} className="rounded-full bg-gradient-to-r from-[#c9962f] to-[#a67516] px-6 py-3 text-sm font-semibold text-white shadow-md transition active:scale-[.98] disabled:opacity-60">
            {busy ? "Waiting for your phone…" : "Yes, notify me"}
          </button>
          <button onClick={later} className="rounded-full px-6 py-2.5 text-sm text-ink/60 hover:bg-black/5">Not now</button>
        </div>
      </div>
    </div>
  );
}
