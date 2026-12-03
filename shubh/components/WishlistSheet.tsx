"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Plus, X } from "lucide-react";
import { closeSheet, createCollection, toggleInCollection, unlike, useWishlist } from "@/lib/wishlist";

const IDEAS = ["Wedding Jewellery", "Daily Wear", "Gold Rings", "Diamond Jewellery", "Anniversary Gifts", "Future Purchases"];

/** One sheet for the whole site (mounted in the layout), so it never sits inside a product link. */
export default function WishlistSheet() {
  const w = useWishlist();
  const slug = w.sheet;
  const [name, setName] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => { setName(""); setMsg(""); }, [slug]);
  useEffect(() => {
    if (!slug) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeSheet();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [slug]);

  if (!slug) return null;
  const saved = w.slugs.includes(slug);
  const add = async (n: string) => {
    const err = await createCollection(n, slug);
    if (err) setMsg(err); else { setName(""); setMsg(""); }
  };
  const unused = IDEAS.filter((i) => !w.collections.some((c) => c.name.toLowerCase() === i.toLowerCase()));

  return (
    <div className="fixed inset-0 z-[95] flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label="Save to wishlist">
      <div className="absolute inset-0 bg-black/40" onClick={closeSheet} />
      <div className="relative max-h-[85vh] w-full overflow-y-auto rounded-t-3xl bg-ivory p-5 sm:max-w-md sm:rounded-3xl">
        <button aria-label="Close" onClick={closeSheet} className="absolute right-3 top-3 rounded-full p-1.5 hover:bg-cream"><X size={20} /></button>
        <h2 className="font-serif text-2xl font-bold text-maroon">{saved ? "Saved to your wishlist" : "Removed from wishlist"}</h2>

        {!w.signedIn ? (
          <div className="mt-3 space-y-3 text-sm">
            <p className="text-muted">It is saved on this device. Sign in to keep it on every device and sort pieces into your own collections, such as Wedding Jewellery or Anniversary Gifts.</p>
            <Link href={`/login?next=${encodeURIComponent("/account?tab=wishlist")}`} onClick={closeSheet} className="btn block text-center">Sign in or create account</Link>
          </div>
        ) : (
          <div className="mt-3 space-y-4">
            {saved && (
              <>
                <div>
                  <p className="mb-2 text-sm font-medium">Add to a collection</p>
                  <ul className="space-y-1.5">
                    {w.collections.map((c) => {
                      const on = c.slugs.includes(slug);
                      return (
                        <li key={c.id}>
                          <button onClick={() => toggleInCollection(c.id, slug, !on)} aria-pressed={on}
                            className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm transition ${on ? "border-maroon bg-white" : "border-line bg-white hover:border-gold"}`}>
                            <span>{c.name} <span className="text-muted">· {c.slugs.length}</span></span>
                            {on && <Check size={16} className="text-maroon" />}
                          </button>
                        </li>
                      );
                    })}
                    {!w.collections.length && <li className="text-sm text-muted">No collections yet. Create your first below.</li>}
                  </ul>
                </div>
                <form onSubmit={(e) => { e.preventDefault(); if (name.trim()) void add(name); }} className="flex gap-2">
                  <input className="field" placeholder="New collection name" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
                  <button className="btn inline-flex items-center gap-1"><Plus size={16} />Create</button>
                </form>
                {unused.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {unused.map((i) => (
                      <button key={i} onClick={() => add(i)} className="rounded-full border border-line bg-white px-3 py-1.5 text-xs hover:border-gold">+ {i}</button>
                    ))}
                  </div>
                )}
                {msg && <p role="alert" className="text-sm text-red-700">{msg}</p>}
              </>
            )}
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          {saved ? (
            <button className="text-sm text-red-700 underline" onClick={() => { void unlike(slug); closeSheet(); }}>Remove from wishlist</button>
          ) : <span />}
          <div className="flex gap-2">
            <Link href="/account?tab=wishlist" onClick={closeSheet} className="btn-ghost">View wishlist</Link>
            <button className="btn" onClick={closeSheet}>Done</button>
          </div>
        </div>
      </div>
    </div>
  );
}
