"use client";
import { useMemo, useSyncExternalStore } from "react";
import { track } from "@/lib/track";

// Each jewellery piece is unique, so the cart is just a list of product slugs.
// Prices are never stored here: they are recalculated by the server.
const KEY = "aurum-cart";
const listeners = new Set<() => void>();

const read = (): string[] => {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "[]"); } catch { return []; }
};
const write = (v: string[]) => {
  try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {}
  listeners.forEach((l) => l());
};
const snapshot = () => { try { return localStorage.getItem(KEY) ?? "[]"; } catch { return "[]"; } }; // a plain string compares by value
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => { listeners.delete(cb); window.removeEventListener("storage", cb); };
};

export function useCart() {
  const raw = useSyncExternalStore(subscribe, snapshot, () => "[]");
  const slugs = useMemo(() => { try { return JSON.parse(raw) as string[]; } catch { return []; } }, [raw]);
  return {
    slugs,
    count: slugs.length,
    has: (s: string) => slugs.includes(s),
    add: (s: string) => { const c = read(); if (!c.includes(s)) { write([...c, s]); track("cart_add", { slug: s }); } },
    remove: (s: string) => { write(read().filter((x) => x !== s)); track("cart_remove", { slug: s }); },
    clear: () => write([]),
  };
}
