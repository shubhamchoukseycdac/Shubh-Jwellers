"use client";
import { useSyncExternalStore } from "react";
import { Heart } from "lucide-react";

const KEY = "aurum-wishlist";
const listeners = new Set<() => void>();

function read(): string[] {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "[]"); } catch { return []; }
}
const snapshot = () => JSON.stringify(read()); // string => stable by value
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => { listeners.delete(cb); window.removeEventListener("storage", cb); };
};

export default function WishlistButton({ slug, label = false }: { slug: string; label?: boolean }) {
  const saved = (JSON.parse(useSyncExternalStore(subscribe, snapshot, () => "[]")) as string[]).includes(slug);
  const toggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const cur = read();
    const next = cur.includes(slug) ? cur.filter((s) => s !== slug) : [...cur, slug];
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
    listeners.forEach((l) => l());
  };
  return (
    <button
      onClick={toggle}
      aria-pressed={saved}
      aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}
      className={
        label
          ? "inline-flex items-center gap-2 rounded-full border border-line px-5 py-3 text-sm font-medium transition hover:border-maroon"
          : "grid h-9 w-9 place-items-center rounded-full bg-white/90 shadow transition hover:scale-110"
      }
    >
      <Heart size={18} className={saved ? "fill-maroon text-maroon" : "text-ink"} />
      {label && (saved ? "Saved to wishlist" : "Add to wishlist")}
    </button>
  );
}
