"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MapPin, MessageCircle, Phone, X } from "lucide-react";
import { inr } from "@/lib/pricing";
import { useWishlist } from "@/lib/wishlist";
import { WHATSAPP_CARE } from "@/lib/site-config";
import type { Store } from "@/lib/types";

interface Item { slug: string; name: string; image: string | null; price: number; in_stock: boolean }
const SEEN = "shubh-liked-popup";

/** Pins share a leading region digits; the closer the match, the nearer the store probably is. */
const pinOf = (s: Store) => s.address.match(/\b\d{6}\b/)?.[0] ?? "";
const score = (pin: string, s: Store) => {
  const p = pinOf(s); let n = 0;
  while (n < 6 && p[n] && p[n] === pin[n]) n++;
  return n;
};

/**
 * "Your selections await": once per visit, shows the pieces a customer has hearted
 * with a quick way to check which store near them can show it.
 */
export default function LikedPopup() {
  const w = useWishlist();
  const path = usePathname();
  const quiet = /^\/(admin|checkout|login|cart|orders)/.test(path); // never interrupt these
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Item[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [pin, setPin] = useState("");
  const [picked, setPicked] = useState<Item | null>(null);
  const [err, setErr] = useState("");
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const tried = useRef<string | null>(null); // one look per visit and sign-in state
  const seenKey = SEEN + (w.signedIn ? "-in" : "-guest"); // shows again after signing in

  // wait for the wishlist to load, then show once per browser session
  useEffect(() => {
    if (quiet || !w.ready || !w.slugs.length || open || tried.current === seenKey) return;
    tried.current = seenKey;
    try { if (sessionStorage.getItem(seenKey)) return; } catch { return; }
    const slugs = w.slugs.slice(0, 2);
    (async () => {
      const r = await fetch(`/api/liked?slugs=${encodeURIComponent(slugs.join(","))}`).then((x) => x.json()).catch(() => null);
      if (!alive.current || !r?.items?.length) return;
      setItems(r.items); setStores(r.stores ?? []);
      setTimeout(() => { if (alive.current) { setOpen(true); try { sessionStorage.setItem(seenKey, "1"); } catch {} } }, 1800);
    })();
  }, [w.ready, w.slugs, open, quiet, seenKey]);

  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [open]);

  const near = useMemo(() => {
    if (!picked || pin.length !== 6) return [];
    return [...stores].sort((a, b) => score(pin, b) - score(pin, a)).slice(0, 2);
  }, [picked, pin, stores]);

  if (!open || quiet) return null;

  const check = (it: Item) => {
    if (!/^[1-9][0-9]{5}$/.test(pin)) { setErr("Enter your 6-digit PIN code first."); setPicked(null); return; }
    setErr(""); setPicked(it);
  };

  return (
    <div className="fixed inset-0 z-[90] grid place-items-center p-4" role="dialog" aria-modal="true" aria-label="Your selections await">
      <div className="absolute inset-0 bg-black/55 backdrop-blur-[2px]" onClick={() => setOpen(false)} />
      <div className="pop-in relative max-h-[92vh] w-full max-w-[34rem] overflow-y-auto bg-ivory p-6 shadow-2xl sm:p-8">
        <button aria-label="Close" onClick={() => setOpen(false)} className="absolute right-4 top-4 rounded-full p-1.5 hover:bg-cream"><X size={22} /></button>
        <h2 className="text-center font-serif text-3xl font-bold text-maroon">Your selections await.</h2>
        <p className="mt-2 text-center text-sm text-muted">Enter your PIN to check availability at a Shubh store near you.</p>

        <label className="mt-5 block text-xs font-semibold text-muted">Your PIN code
          <input value={pin} inputMode="numeric" maxLength={6} placeholder="e.g. 452001"
            onChange={(e) => { setPin(e.target.value.replace(/\D/g, "")); setErr(""); }}
            className="mt-1.5 w-full border border-line bg-white px-4 py-3 text-base font-normal text-ink outline-none focus:border-gold" />
        </label>
        {err && <p role="alert" className="mt-2 text-sm text-red-700">{err}</p>}

        <div className="mt-5 grid grid-cols-2 gap-4">
          {items.map((it) => (
            <div key={it.slug} className={`flex flex-col ${picked?.slug === it.slug ? "ring-2 ring-gold ring-offset-4 ring-offset-ivory" : ""}`}>
              <Link href={`/product/${it.slug}`} onClick={() => setOpen(false)} className="block">
                <div className="aspect-square overflow-hidden bg-cream">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {it.image && <img src={it.image} alt={it.name} className="h-full w-full object-cover transition duration-500 hover:scale-105" />}
                </div>
                <p className="mt-2.5 line-clamp-1 font-serif text-base font-semibold">{it.name}</p>
                <p className="text-sm font-semibold tabular-nums">{inr(it.price)}</p>
              </Link>
              <button onClick={() => check(it)} className="mt-2 w-full bg-maroon py-2.5 text-xs font-semibold text-ivory transition hover:bg-maroon-dark">
                Check Store Availability
              </button>
            </div>
          ))}
        </div>

        {picked && (
          <div className="mt-5 space-y-3 border-t border-line pt-4" aria-live="polite">
            <p className="text-sm font-medium">
              {picked.in_stock ? <>“{picked.name}” is available. Nearest Shubh {near.length === 1 ? "store" : "stores"} to {pin}:</> : <>Sorry, “{picked.name}” is out of stock right now.</>}
            </p>
            {picked.in_stock && near.map((s) => (
              <div key={s.id} className="rounded-2xl border border-line bg-white p-3.5 text-sm">
                <p className="font-semibold">{s.name} <span className="font-normal text-muted">· {s.city}</span></p>
                <p className="mt-0.5 flex gap-1.5 text-xs text-muted"><MapPin size={14} className="mt-px shrink-0" /> {s.address}</p>
                <div className="mt-2.5 flex flex-wrap gap-2 text-xs">
                  <a className="inline-flex items-center gap-1 rounded-full bg-maroon px-3.5 py-1.5 font-medium text-ivory" target="_blank" rel="noopener"
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${s.name} ${s.address}`)}`}><MapPin size={13} /> Directions</a>
                  {s.phone && <a className="inline-flex items-center gap-1 rounded-full border border-line px-3.5 py-1.5" href={`tel:${s.phone.replace(/\s/g, "")}`}><Phone size={13} /> Call</a>}
                  {WHATSAPP_CARE && (
                    <a className="inline-flex items-center gap-1 rounded-full border border-line px-3.5 py-1.5" target="_blank" rel="noopener"
                      href={`https://wa.me/${WHATSAPP_CARE}?text=${encodeURIComponent(`Hi, I'd like to see "${picked.name}" at ${s.name}. PIN ${pin}.`)}`}><MessageCircle size={13} /> Ask on WhatsApp</a>
                  )}
                </div>
              </div>
            ))}
            {picked.in_stock && !near.length && <p className="text-sm text-muted">No store details yet. Please call us to confirm.</p>}
          </div>
        )}
        <p className="mt-5 text-center text-xs text-muted">Stock is confirmed by the store when you visit or call.</p>
      </div>
    </div>
  );
}
