"use client";
import { useSyncExternalStore } from "react";

// "yes" = the customer agreed that Shubh may record what they view, search and save, to personalise
// the shop and let customer care help. "no" = nothing is sent to our servers.
const KEY = "shubh-consent";
const listeners = new Set<() => void>();

export type Consent = "yes" | "no" | null;
export const getConsent = (): Consent => {
  try { const v = localStorage.getItem(KEY); return v === "yes" || v === "no" ? v : null; } catch { return null; }
};
export function setConsent(v: "yes" | "no") {
  try { localStorage.setItem(KEY, v); } catch {}
  listeners.forEach((l) => l());
}
const subscribe = (cb: () => void) => { listeners.add(cb); window.addEventListener("storage", cb); return () => { listeners.delete(cb); window.removeEventListener("storage", cb); }; };
export const useConsent = (): Consent => useSyncExternalStore(subscribe, getConsent, () => null);
