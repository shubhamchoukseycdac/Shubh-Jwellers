"use client";
import { useSyncExternalStore } from "react";
import { onUserChange, peekUser } from "./session";
import { supabase } from "./supabase";
import { track } from "./track";

export interface WishCollection { id: string; name: string; slugs: string[] }
export interface WishState { slugs: string[]; collections: WishCollection[]; signedIn: boolean; ready: boolean; sheet: string | null }

// Guests keep hearts on this device. Signed-in customers keep them in the database, plus their own collections.
const LOCAL_KEY = "shubh-wishlist";
const OLD_KEY = "aurum-wishlist";

let state: WishState = { slugs: [], collections: [], signedIn: false, ready: false, sheet: null };
const listeners = new Set<() => void>();
const set = (p: Partial<WishState>) => { state = { ...state, ...p }; listeners.forEach((l) => l()); };

const readLocal = (): string[] => {
  try { return JSON.parse(localStorage.getItem(LOCAL_KEY) ?? localStorage.getItem(OLD_KEY) ?? "[]"); } catch { return []; }
};
const writeLocal = (v: string[]) => { try { localStorage.setItem(LOCAL_KEY, JSON.stringify(v)); } catch {} };

let booted = false;
let loadedFor: string | null | undefined;

async function loadFromDb(uid: string) {
  const sb = supabase();
  const [items, cols, links] = await Promise.all([
    // Always ask for THIS customer's rows. An admin account is allowed to read everyone's wishlists,
    // so without these filters an admin saw other customers' hearts and could never remove them.
    sb.from("wishlist_items").select("product_slug, created_at").eq("user_id", uid).order("created_at", { ascending: false }),
    sb.from("wishlist_collections").select("id, name").eq("user_id", uid).order("created_at"),
    sb.from("wishlist_collection_items").select("collection_id, product_slug"),
  ]);
  let slugs = ((items.data ?? []) as any[]).map((r) => String(r.product_slug));
  // hearts saved before signing in move into the account
  const local = readLocal().filter((s) => !slugs.includes(s));
  if (local.length) {
    await sb.from("wishlist_items").upsert(local.map((product_slug) => ({ user_id: uid, product_slug })), { onConflict: "user_id,product_slug" });
    slugs = [...local, ...slugs];
    writeLocal([]);
  }
  const mine = new Set(((cols.data ?? []) as any[]).map((c) => String(c.id)));
  const linkRows = ((links.data ?? []) as any[]).filter((l) => mine.has(String(l.collection_id)));
  const collections = ((cols.data ?? []) as any[]).map((c) => ({
    id: String(c.id), name: String(c.name),
    slugs: linkRows.filter((l) => l.collection_id === c.id).map((l) => String(l.product_slug)),
  }));
  set({ slugs, collections, signedIn: true, ready: true });
}

function boot() {
  if (booted) return;
  booted = true;
  onUserChange((u) => {
    const key = u?.id ?? null;
    if (loadedFor === key) return;
    loadedFor = key;
    if (!u) { set({ slugs: readLocal(), collections: [], signedIn: false, ready: true }); return; }
    void loadFromDb(u.id).catch(() => set({ slugs: readLocal(), signedIn: true, ready: true }));
  });
  if (!peekUser()) set({ slugs: readLocal(), ready: true });
}

const subscribe = (cb: () => void) => { boot(); listeners.add(cb); return () => { listeners.delete(cb); }; };
const snapshot = () => state;
const server: WishState = { slugs: [], collections: [], signedIn: false, ready: false, sheet: null };

export const useWishlist = (): WishState => useSyncExternalStore(subscribe, snapshot, () => server);

// ───────── actions ─────────
export async function like(slug: string) {
  if (state.slugs.includes(slug)) return;
  set({ slugs: [slug, ...state.slugs] });
  track("wishlist", { slug });
  const u = peekUser();
  if (u) { await supabase().from("wishlist_items").upsert({ user_id: u.id, product_slug: slug }, { onConflict: "user_id,product_slug" }); }
  else writeLocal(state.slugs);
}

export async function unlike(slug: string) {
  set({ slugs: state.slugs.filter((s) => s !== slug), collections: state.collections.map((c) => ({ ...c, slugs: c.slugs.filter((s) => s !== slug) })) });
  const u = peekUser();
  if (u) {
    const sb = supabase();
    const ids = state.collections.map((c) => c.id);
    // both deletes at once, in the background; the screen has already updated
    void Promise.all([
      sb.from("wishlist_items").delete().eq("user_id", u.id).eq("product_slug", slug),
      ids.length ? sb.from("wishlist_collection_items").delete().in("collection_id", ids).eq("product_slug", slug) : null,
    ]).catch(() => undefined);
  } else writeLocal(state.slugs);
}

export async function createCollection(name: string, slug?: string): Promise<string | null> {
  const u = peekUser();
  const clean = name.trim().slice(0, 60);
  if (!u || !clean) return "Sign in to create a collection.";
  const existing = state.collections.find((c) => c.name.toLowerCase() === clean.toLowerCase());
  if (existing) { if (slug) await toggleInCollection(existing.id, slug, true); return null; }
  const { data, error } = await supabase().from("wishlist_collections").insert({ user_id: u.id, name: clean }).select("id, name").single();
  if (error || !data) return error?.message ?? "Could not create the collection.";
  set({ collections: [...state.collections, { id: String((data as any).id), name: clean, slugs: [] }] });
  if (slug) await toggleInCollection(String((data as any).id), slug, true);
  return null;
}

export async function toggleInCollection(collectionId: string, slug: string, on: boolean) {
  set({
    collections: state.collections.map((c) =>
      c.id !== collectionId ? c : { ...c, slugs: on ? [...new Set([...c.slugs, slug])] : c.slugs.filter((s) => s !== slug) }),
  });
  const sb = supabase();
  if (on) await sb.from("wishlist_collection_items").upsert({ collection_id: collectionId, product_slug: slug }, { onConflict: "collection_id,product_slug" });
  else await sb.from("wishlist_collection_items").delete().eq("collection_id", collectionId).eq("product_slug", slug);
}

export async function deleteCollection(id: string) {
  set({ collections: state.collections.filter((c) => c.id !== id) });
  await supabase().from("wishlist_collections").delete().eq("id", id);
}

export const openSheet = (slug: string) => set({ sheet: slug });
export const closeSheet = () => set({ sheet: null });

/**
 * Hearts for pieces that were deleted or hidden no longer count (or show). Kept in memory only,
 * so a piece that comes back in the shop is still in the customer's saved list.
 */
export function reconcile(valid: string[]) {
  if (!state.ready || !valid.length) return;
  const ok = new Set(valid);
  if (state.slugs.every((s) => ok.has(s)) && state.collections.every((c) => c.slugs.every((s) => ok.has(s)))) return;
  set({
    slugs: state.slugs.filter((s) => ok.has(s)),
    collections: state.collections.map((c) => ({ ...c, slugs: c.slugs.filter((s) => ok.has(s)) })),
  });
}
