"use client";
import { useEffect, useState } from "react";
import { Undo2, X } from "lucide-react";
import { RETURN_DAYS, RETURN_POLICY } from "@/lib/site-config";

/** A visible "7 days return" badge; tapping it explains the conditions. */
export default function ReturnPolicy() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [open]);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog"
        className="flex w-full items-center gap-3 rounded-2xl border border-line bg-white p-3.5 text-left transition hover:border-gold hover:shadow-md">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-cream text-maroon"><Undo2 size={22} /></span>
        <span className="text-sm">
          <span className="block font-semibold text-maroon">{RETURN_DAYS} days return</span>
          <span className="text-xs text-muted">Tap to read the conditions</span>
        </span>
      </button>
      {open && (
        <div className="fixed inset-0 z-[90] flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={`${RETURN_DAYS} days return policy`}>
          <div className="absolute inset-0 bg-black/45" onClick={() => setOpen(false)} />
          <div className="relative max-h-[88vh] w-full overflow-y-auto rounded-t-3xl bg-ivory p-6 sm:max-w-lg sm:rounded-3xl">
            <button aria-label="Close" onClick={() => setOpen(false)} className="absolute right-4 top-4 rounded-full p-1.5 hover:bg-cream"><X size={20} /></button>
            <h2 className="font-serif text-2xl font-bold text-maroon">{RETURN_DAYS} days return</h2>
            <p className="mt-2 text-sm text-muted">{RETURN_POLICY.summary}</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              {RETURN_POLICY.conditions.map((c) => (
                <li key={c} className="flex gap-2.5"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />{c}</li>
              ))}
            </ul>
            <p className="mt-4 rounded-xl bg-cream p-3 text-xs text-muted">{RETURN_POLICY.note}</p>
            <p className="mt-4 text-xs text-muted">To start a return, open the order under <strong>My orders</strong> after it is delivered.</p>
            <button className="btn mt-5 w-full" onClick={() => setOpen(false)}>Got it</button>
          </div>
        </div>
      )}
    </>
  );
}
