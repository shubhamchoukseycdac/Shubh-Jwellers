"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Bell, Heart, Package, Trash2, User } from "lucide-react";
import BrandLoader from "./BrandLoader";
import ProductCard from "./ProductCard";
import { setConsent, useConsent } from "@/lib/consent";
import { blankProfile, loadProfile, saveProfile, STATES, TOPICS, validateProfile, type Profile } from "@/lib/profile";
import { currentSubscription, disablePush, enablePush, pushSupported } from "@/lib/push";
import { useUser } from "@/lib/session";
import { supabase } from "@/lib/supabase";
import { createCollection, deleteCollection, toggleInCollection, unlike, useWishlist } from "@/lib/wishlist";
import type { GoldRates, JewelryType, Product } from "@/lib/types";

type Tab = "profile" | "wishlist" | "notifications";

export default function AccountClient({ types }: { types: JewelryType[] }) {
  const user = useUser();
  const sp = useSearchParams();
  const router = useRouter();
  const asked = sp.get("tab");
  const tab: Tab = asked === "wishlist" || asked === "notifications" ? asked : "profile"; // always follows the address

  if (user === undefined) return <BrandLoader />;
  if (!user)
    return (
      <div className="mx-auto max-w-md py-24 text-center">
        <h1 className="font-serif text-4xl font-bold text-maroon">My account</h1>
        <p className="mt-2 text-muted">Sign in to see your profile, saved pieces and orders.</p>
        <Link href="/login?next=/account" className="mt-6 inline-block rounded-full bg-maroon px-7 py-3 text-sm text-ivory">Sign in or create account</Link>
      </div>
    );

  const tabs: [Tab, string, React.ReactNode][] = [
    ["profile", "Profile", <User key="p" size={16} />],
    ["wishlist", "Wishlist", <Heart key="w" size={16} />],
    ["notifications", "Notifications", <Bell key="n" size={16} />],
  ];
  const go = (t: Tab) => router.replace(`/account?tab=${t}`, { scroll: false });

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 md:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-3xl font-bold text-maroon md:text-4xl">My account</h1>
        <div className="flex gap-2">
          <Link href="/orders" className="btn-ghost inline-flex items-center gap-1.5"><Package size={16} /> My orders</Link>
          <button className="btn-ghost" onClick={() => supabase().auth.signOut().then(() => (window.location.href = "/"))}>Sign out</button>
        </div>
      </div>
      <div role="tablist" className="mt-6 flex gap-2 overflow-x-auto border-b border-line pb-3 hide-scrollbar">
        {tabs.map(([k, label, icon]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => go(k)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium ${tab === k ? "bg-maroon text-ivory" : "hover:bg-cream"}`}>
            {icon}{label}
          </button>
        ))}
      </div>
      <div className="mt-6">
        {tab === "profile" && <ProfileTab types={types} />}
        {tab === "wishlist" && <WishlistTab />}
        {tab === "notifications" && <NotifyTab />}
      </div>
    </div>
  );
}

// ───────────────────────── Profile ─────────────────────────
function ProfileTab({ types }: { types: JewelryType[] }) {
  const user = useUser();
  const [p, setP] = useState<Profile | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (user) loadProfile(user).then(setP).catch(() => user && setP(blankProfile(user))); }, [user]);
  if (!p) return <BrandLoader label="Loading your profile" />;
  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => setP((x) => (x ? { ...x, [k]: v } : x));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const bad = validateProfile(p);
    if (bad) return setMsg({ ok: false, text: bad });
    setBusy(true); setMsg(null);
    const err = await saveProfile(p);
    setMsg(err ? { ok: false, text: err } : { ok: true, text: "Profile saved." });
    setBusy(false);
  };
  const input = (k: keyof Profile, label: string, extra: Record<string, unknown> = {}) => (
    <label className="block text-sm font-medium">{label}
      <input className="field mt-1" value={String(p[k] ?? "")} onChange={(e) => set(k, e.target.value as never)} {...extra} />
    </label>
  );

  return (
    <form onSubmit={submit} className="space-y-5 rounded-3xl border border-line bg-white p-5 md:p-7">
      <div className="grid gap-4 sm:grid-cols-2">
        {input("full_name", "Full name", { autoComplete: "name" })}
        {input("mobile", "Mobile number", { inputMode: "numeric", maxLength: 10, autoComplete: "tel-national", placeholder: "10-digit number" })}
        <label className="block text-sm font-medium">Email
          <input className="field mt-1 bg-cream" value={p.email} readOnly aria-readonly />
        </label>
        <label className="block text-sm font-medium">Gender
          <select className="field mt-1" value={p.gender} onChange={(e) => set("gender", e.target.value as Profile["gender"])}>
            <option value="">Select…</option>
            <option value="female">Female</option><option value="male">Male</option>
            <option value="other">Other</option><option value="na">Prefer not to say</option>
          </select>
        </label>
        <label className="block text-sm font-medium">Date of birth
          <input type="date" className="field mt-1" value={p.dob} max={new Date().toISOString().slice(0, 10)} onChange={(e) => set("dob", e.target.value)} />
        </label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">{input("address_line1", "Address", { autoComplete: "address-line1" })}</div>
        <div className="sm:col-span-2">{input("address_line2", "Area, landmark (optional)", { autoComplete: "address-line2" })}</div>
        {input("city", "City", { autoComplete: "address-level2" })}
        <label className="block text-sm font-medium">State
          <select className="field mt-1" value={p.state} onChange={(e) => set("state", e.target.value)} autoComplete="address-level1">
            <option value="">Select…</option>
            {STATES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        {input("pincode", "PIN code", { inputMode: "numeric", maxLength: 6, autoComplete: "postal-code" })}
      </div>
      <div>
        <p className="text-sm font-medium">What do you like? <span className="font-normal text-muted">We use this to suggest pieces.</span></p>
        <div className="mt-2 flex flex-wrap gap-2">
          {types.map((t) => {
            const on = p.interests.includes(t.slug);
            return (
              <button type="button" key={t.slug} aria-pressed={on}
                onClick={() => set("interests", on ? p.interests.filter((x) => x !== t.slug) : [...p.interests, t.slug])}
                className={`rounded-full border px-3.5 py-1.5 text-sm transition ${on ? "border-maroon bg-maroon text-ivory" : "border-line hover:border-gold"}`}>
                {t.name}{t.section_slug ? <span className="opacity-60"> · {t.section_slug}</span> : null}
              </button>
            );
          })}
        </div>
      </div>
      {msg && <p role="status" className={`text-sm ${msg.ok ? "text-green-800" : "text-red-700"}`}>{msg.text}</p>}
      <button className="btn" disabled={busy}>{busy ? "Saving…" : "Save profile"}</button>
    </form>
  );
}

// ───────────────────────── Wishlist ─────────────────────────
function WishlistTab() {
  const w = useWishlist();
  const [products, setProducts] = useState<Product[]>([]);
  const [gold, setGold] = useState<GoldRates | null>(null);
  const [loaded, setLoaded] = useState(false);
  const key = w.slugs.join(",");
  // Fetch only saved pieces we do not have yet. Removing one never calls the server, so it vanishes at once.
  useEffect(() => {
    if (!w.ready) return;
    const have = new Set(products.map((p) => p.slug));
    const missing = w.slugs.filter((s) => !have.has(s));
    if (!missing.length) { setLoaded(true); return; }
    let live = true;
    fetch(`/api/wishlist-products?slugs=${encodeURIComponent(missing.join(","))}`).then((r) => r.json()).then((d) => {
      if (!live) return;
      setProducts((cur) => { const m = new Map(cur.map((p) => [p.slug, p])); (d.products ?? []).forEach((p: Product) => m.set(p.slug, p)); return [...m.values()]; });
      if (d.gold) setGold(d.gold);
      setLoaded(true);
    }).catch(() => live && setLoaded(true));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [w.ready, key]);
  const [sel, setSel] = useState<string>("all");
  const [name, setName] = useState("");
  const [err, setErr] = useState("");
  const by = useMemo(() => new Map(products.map((p) => [p.slug, p])), [products]);
  const col = w.collections.find((c) => c.id === sel);
  const slugs = col ? col.slugs : w.slugs;
  const list = slugs.map((s) => by.get(s)).filter((p): p is Product => Boolean(p));

  if (!w.ready || !loaded) return <BrandLoader label="Loading your wishlist" />;
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <button onClick={() => setSel("all")} className={`rounded-full border px-4 py-1.5 text-sm ${sel === "all" ? "border-maroon bg-maroon text-ivory" : "border-line hover:border-gold"}`}>All saved · {w.slugs.length}</button>
        {w.collections.map((c) => (
          <button key={c.id} onClick={() => setSel(c.id)} className={`rounded-full border px-4 py-1.5 text-sm ${sel === c.id ? "border-maroon bg-maroon text-ivory" : "border-line hover:border-gold"}`}>{c.name} · {c.slugs.length}</button>
        ))}
      </div>
      {w.signedIn && (
        <form onSubmit={async (e) => { e.preventDefault(); const r = await createCollection(name); if (r) setErr(r); else { setErr(""); setName(""); } }} className="mt-3 flex max-w-sm gap-2">
          <input className="field" placeholder="New collection, e.g. Anniversary Gifts" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
          <button className="btn">Create</button>
        </form>
      )}
      {err && <p role="alert" className="mt-2 text-sm text-red-700">{err}</p>}
      {col && (
        <button className="mt-3 inline-flex items-center gap-1.5 text-sm text-red-700 underline" onClick={() => { if (confirm(`Delete the collection "${col.name}"? The pieces stay in your wishlist.`)) { void deleteCollection(col.id); setSel("all"); } }}>
          <Trash2 size={14} /> Delete this collection
        </button>
      )}
      {list.length ? (
        <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-7 md:grid-cols-4 md:gap-x-4">
          {list.map((p) => (
            <div key={p.slug}>
              {gold && <ProductCard product={p} gold={gold} />}
              <button className="mt-1 text-xs text-muted underline" onClick={() => (col ? toggleInCollection(col.id, p.slug, false) : unlike(p.slug))}>
                {col ? "Remove from collection" : "Remove from wishlist"}
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-6 rounded-2xl border border-dashed border-line py-16 text-center">
          <p className="font-serif text-2xl">{col ? "This collection is empty" : "Nothing saved yet"}</p>
          <p className="mt-1 text-sm text-muted">Tap the heart on any piece to save it here.</p>
          <Link href="/shop" className="btn mt-4 inline-block">Browse jewellery</Link>
        </div>
      )}
    </div>
  );
}

// ───────────────────────── Notifications ─────────────────────────
function NotifyTab() {
  const user = useUser();
  const consent = useConsent();
  const [p, setP] = useState<Profile | null>(null);
  const [on, setOn] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (user) loadProfile(user).then(setP).catch(() => undefined); }, [user]);
  useEffect(() => { currentSubscription().then((s) => setOn(Boolean(s))).catch(() => undefined); }, []);
  if (!p) return <BrandLoader label="Loading" />;

  const save = async (next: Profile) => {
    setP(next);
    const bad = validateProfile(next);
    if (bad) return setMsg({ ok: false, text: bad });
    const err = await saveProfile(next);
    setMsg(err ? { ok: false, text: err } : { ok: true, text: "Saved." });
    if (on && !err) void enablePush(next.notify_topics); // keep this device's topics in step
  };
  const toggleTopic = (k: string) => save({ ...p, notify_topics: p.notify_topics.includes(k) ? p.notify_topics.filter((x) => x !== k) : [...p.notify_topics, k] });

  const turnOn = async () => {
    setBusy(true);
    const r = await enablePush(p.notify_topics);
    setMsg({ ok: r.ok, text: r.message }); setOn(r.ok); setBusy(false);
  };
  const turnOff = async () => { setBusy(true); await disablePush(); setOn(false); setMsg({ ok: true, text: "Notifications are off for this device." }); setBusy(false); };

  return (
    <div className="space-y-5">
      <section className="rounded-3xl border border-line bg-white p-5 md:p-7">
        <h2 className="font-serif text-2xl font-semibold">What would you like to hear about?</h2>
        <ul className="mt-3 divide-y divide-line">
          {TOPICS.map((t) => (
            <li key={t.key}>
              <label className="flex cursor-pointer items-center justify-between gap-4 py-3">
                <span><span className="block text-sm font-medium">{t.label}</span><span className="text-xs text-muted">{t.hint}</span></span>
                <input type="checkbox" className="h-5 w-5 accent-[var(--color-maroon)]" checked={p.notify_topics.includes(t.key)} onChange={() => toggleTopic(t.key)} />
              </label>
            </li>
          ))}
        </ul>
      </section>

      <section className="grid gap-5 md:grid-cols-2">
        <div className="rounded-3xl border border-line bg-white p-5 md:p-7">
          <h3 className="font-serif text-xl font-semibold">Phone notifications</h3>
          <p className="mt-1 text-sm text-muted">Alerts on this device, even when Shubh is closed.{!pushSupported() && " Your browser does not support them. On iPhone, add Shubh to your Home Screen first."}</p>
          {pushSupported() && (on
            ? <button className="btn-ghost mt-4" disabled={busy} onClick={turnOff}>Turn off on this device</button>
            : <button className="btn mt-4" disabled={busy} onClick={turnOn}>{busy ? "Please wait…" : "Turn on notifications"}</button>)}
        </div>
        <div className="rounded-3xl border border-line bg-white p-5 md:p-7">
          <h3 className="font-serif text-xl font-semibold">WhatsApp updates</h3>
          <p className="mt-1 text-sm text-muted">Gold rate and new arrival messages on WhatsApp{p.mobile ? ` to ${p.mobile}` : ""}. You can stop at any time.</p>
          <label className="mt-4 flex items-center gap-3 text-sm">
            <input type="checkbox" className="h-5 w-5 accent-[var(--color-maroon)]" checked={p.whatsapp_opt_in} onChange={(e) => save({ ...p, whatsapp_opt_in: e.target.checked })} />
            Send me updates on WhatsApp
          </label>
          {!p.mobile && <p className="mt-2 text-xs text-muted">Add your mobile number in Profile first.</p>}
        </div>
      </section>

      <section className="rounded-3xl border border-line bg-white p-5 md:p-7">
        <h3 className="font-serif text-xl font-semibold">Personalisation</h3>
        <p className="mt-1 text-sm text-muted">Let Shubh remember the pieces you view, search, save and add to cart, to suggest jewellery and so our team can help you. Turn it off and we stop recording.</p>
        <label className="mt-4 flex items-center gap-3 text-sm">
          <input type="checkbox" className="h-5 w-5 accent-[var(--color-maroon)]" checked={consent === "yes"}
            onChange={(e) => { setConsent(e.target.checked ? "yes" : "no"); void save({ ...p, tracking_consent: e.target.checked }); }} />
          Personalise my experience
        </label>
        <p className="mt-2 text-xs text-muted"><Link href="/privacy" className="underline">How we use your data</Link></p>
      </section>
      {msg && <p role="status" className={`text-sm ${msg.ok ? "text-green-800" : "text-red-700"}`}>{msg.text}</p>}
    </div>
  );
}
