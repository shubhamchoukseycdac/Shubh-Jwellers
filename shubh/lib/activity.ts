// Turns raw customer activity into the lists customer care works from. Pure functions, no database calls.

export interface Ev { id?: number; user_id: string | null; anon_id?: string | null; kind: string; product_slug: string | null; query: string | null; meta?: any; created_at: string }
export interface Prof { user_id: string; full_name: string | null; mobile: string | null; email: string | null; city: string | null; state?: string | null; interests?: string[] | null; gender?: string | null; dob?: string | null; whatsapp_opt_in?: boolean | null; tracking_consent?: boolean | null; created_at?: string }
export interface Ord { user_id: string; status: string; created_at: string }
export interface Wish { user_id: string; product_slug: string; created_at?: string }

const DAY = 86_400_000;
const PAID = ["paid", "shipped", "delivered"];

export interface ProductStat { slug: string; views: number; saves: number; carts: number; people: number }

export function productStats(events: Ev[], wish: Wish[]): ProductStat[] {
  const m = new Map<string, ProductStat & { who: Set<string> }>();
  const get = (slug: string) => { let s = m.get(slug); if (!s) { s = { slug, views: 0, saves: 0, carts: 0, people: 0, who: new Set() }; m.set(slug, s); } return s; };
  for (const e of events) {
    if (!e.product_slug) continue;
    const s = get(e.product_slug);
    const who = e.user_id ?? e.anon_id ?? "";
    if (e.kind === "view") s.views++;
    else if (e.kind === "wishlist") s.saves++;
    else if (e.kind === "cart_add") s.carts++;
    else continue;
    if (who) s.who.add(who);
  }
  const savedBy = new Map<string, Set<string>>();
  for (const w of wish) { (savedBy.get(w.product_slug) ?? savedBy.set(w.product_slug, new Set()).get(w.product_slug)!).add(w.user_id); }
  for (const [slug, users] of savedBy) { const s = get(slug); s.saves = Math.max(s.saves, users.size); users.forEach((u) => s.who.add(u)); }
  return [...m.values()].map(({ who, ...s }) => ({ ...s, people: who.size }))
    .sort((a, b) => (b.carts * 5 + b.saves * 3 + b.views) - (a.carts * 5 + a.saves * 3 + a.views));
}

export function topSearches(events: Ev[], limit = 12): { q: string; n: number }[] {
  const m = new Map<string, number>();
  for (const e of events) if (e.kind === "search" && e.query) { const q = e.query.trim().toLowerCase(); m.set(q, (m.get(q) ?? 0) + 1); }
  return [...m].map(([q, n]) => ({ q, n })).sort((a, b) => b.n - a.n).slice(0, limit);
}

export interface Lead { user_id: string; slugs: string[]; last: string; reachedCheckout: boolean }

/** Signed-in customers who put pieces in the cart or opened checkout in the last 14 days and have not paid since. */
export function abandoned(events: Ev[], orders: Ord[], now = Date.now()): Lead[] {
  const by = new Map<string, Ev[]>();
  for (const e of events) if (e.user_id && now - +new Date(e.created_at) < 14 * DAY && ["cart_add", "cart_remove", "checkout_start"].includes(e.kind)) {
    (by.get(e.user_id) ?? by.set(e.user_id, []).get(e.user_id)!).push(e);
  }
  const out: Lead[] = [];
  for (const [user_id, list] of by) {
    list.sort((a, b) => +new Date(a.created_at) - +new Date(b.created_at));
    const cart = new Set<string>();
    let last = "", reached = false;
    for (const e of list) {
      if (e.kind === "cart_add" && e.product_slug) cart.add(e.product_slug);
      if (e.kind === "cart_remove" && e.product_slug) cart.delete(e.product_slug);
      if (e.kind === "checkout_start") reached = true;
      last = e.created_at;
    }
    if (!cart.size && !reached) continue;
    const bought = orders.some((o) => o.user_id === user_id && PAID.includes(o.status) && +new Date(o.created_at) >= +new Date(last) - 3600_000);
    if (!bought) out.push({ user_id, slugs: [...cart], last, reachedCheckout: reached });
  }
  return out.sort((a, b) => +new Date(b.last) - +new Date(a.last));
}

export interface Warm { user_id: string; slug: string; why: string; last: string }

/** Customers who keep coming back to one piece (3+ views) or saved it, and have not bought. Good people to phone. */
export function warmLeads(events: Ev[], wish: Wish[], orders: Ord[], skip: Set<string>): Warm[] {
  const views = new Map<string, { n: number; last: string }>();
  for (const e of events) if (e.kind === "view" && e.user_id && e.product_slug) {
    const k = `${e.user_id}|${e.product_slug}`; const v = views.get(k) ?? { n: 0, last: e.created_at };
    v.n++; if (e.created_at > v.last) v.last = e.created_at; views.set(k, v);
  }
  const out = new Map<string, Warm>();
  for (const [k, v] of views) if (v.n >= 3) { const [user_id, slug] = k.split("|"); out.set(user_id, { user_id, slug, why: `viewed ${v.n} times`, last: v.last }); }
  for (const w of wish) if (!out.has(w.user_id)) out.set(w.user_id, { user_id: w.user_id, slug: w.product_slug, why: "saved to wishlist", last: w.created_at ?? "" });
  const buyers = new Set(orders.filter((o) => PAID.includes(o.status)).map((o) => o.user_id));
  return [...out.values()].filter((w) => !skip.has(w.user_id) && !buyers.has(w.user_id)).sort((a, b) => b.last.localeCompare(a.last));
}

export function issues(events: Ev[], now = Date.now()): Ev[] {
  return events.filter((e) => ["payment_failed", "checkout_error"].includes(e.kind) && now - +new Date(e.created_at) < 14 * DAY)
    .sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at));
}

export const waLink = (mobile: string | null | undefined, text: string) => {
  const d = (mobile ?? "").replace(/\D/g, "").slice(-10);
  return d.length === 10 ? `https://wa.me/91${d}?text=${encodeURIComponent(text)}` : null;
};
