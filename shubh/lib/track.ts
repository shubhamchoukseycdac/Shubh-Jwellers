"use client";
import { getConsent } from "./consent";
import { peekUser } from "./session";
import { hasSupabase, supabase } from "./supabase";

export type EventKind =
  | "view" | "search" | "cart_add" | "cart_remove" | "wishlist" | "checkout_start" | "payment_failed" | "checkout_error";

// ───────── On this device only: feeds "recommended for you" and "recently viewed" ─────────
const LOCAL = "shubh-activity";
interface Local { views: { slug: string; type: string; t: number }[]; searches: { q: string; t: number }[] }
const readLocal = (): Local => {
  try { const v = JSON.parse(localStorage.getItem(LOCAL) ?? "null"); if (v?.views && v?.searches) return v; } catch {}
  return { views: [], searches: [] };
};
const listeners = new Set<() => void>();
const writeLocal = (l: Local) => { try { localStorage.setItem(LOCAL, JSON.stringify(l)); } catch {} listeners.forEach((f) => f()); };
export const subscribeActivity = (cb: () => void) => { listeners.add(cb); window.addEventListener("storage", cb); return () => { listeners.delete(cb); window.removeEventListener("storage", cb); }; };
export const activitySnapshot = () => { try { return localStorage.getItem(LOCAL) ?? ""; } catch { return ""; } };
export const parseActivity = (raw: string): Local => { try { const v = JSON.parse(raw); if (v?.views) return v; } catch {} return { views: [], searches: [] }; };

export function rememberView(slug: string, type: string) {
  const l = readLocal();
  l.views = [{ slug, type, t: Date.now() }, ...l.views.filter((v) => v.slug !== slug)].slice(0, 30);
  writeLocal(l);
}
export function rememberSearch(q: string) {
  const term = q.trim().toLowerCase();
  if (term.length < 2) return;
  const l = readLocal();
  l.searches = [{ q: term, t: Date.now() }, ...l.searches.filter((s) => s.q !== term)].slice(0, 15);
  writeLocal(l);
}

// ───────── To our servers, only after the customer said yes ─────────
function anonId(): string {
  try {
    let id = localStorage.getItem("shubh-anon");
    if (!id) { id = (crypto.randomUUID?.() ?? String(Math.random()).slice(2)) as string; localStorage.setItem("shubh-anon", id); }
    return id;
  } catch { return "unknown"; }
}

/** Fire-and-forget. Never throws, never blocks the screen. */
export function track(kind: EventKind, d: { slug?: string; query?: string; meta?: Record<string, unknown> } = {}) {
  if (!hasSupabase || getConsent() !== "yes") return;
  try {
    const u = peekUser();
    void supabase().from("activity_events").insert({
      kind, user_id: u?.id ?? null, anon_id: anonId(),
      product_slug: d.slug?.slice(0, 120) ?? null, query: d.query?.slice(0, 120) ?? null, meta: d.meta ?? null,
    }).then(() => undefined, () => undefined);
  } catch { /* tracking must never break the shop */ }
}
