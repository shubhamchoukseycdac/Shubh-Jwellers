"use client";
import { useEffect, useState } from "react";
import { friendlyError, supabase } from "@/lib/supabase";
import { fmtDate } from "@/lib/order-ui";

type Mode = "all" | "interest" | "segment" | "product";
const SEGMENTS = [
  { v: "abandoned", l: "Started buying but did not finish (last 14 days)" },
  { v: "wishlisted", l: "Saved pieces to their wishlist" },
  { v: "purchased", l: "Have bought from us before" },
];
const LINKS = [
  { v: "/", l: "Home page" }, { v: "/shop", l: "All jewellery" }, { v: "/collections", l: "Collections" },
  { v: "/gold-rate", l: "Gold rate" }, { v: "/exchange", l: "Gold exchange" },
];

export default function NotifyAdmin() {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [link, setLink] = useState("/shop");
  const [custom, setCustom] = useState("");
  const [push, setPush] = useState(true);
  const [wa, setWa] = useState(false);
  const [mode, setMode] = useState<Mode>("all");
  const [interests, setInterests] = useState<string[]>([]);
  const [segment, setSegment] = useState("abandoned");
  const [product, setProduct] = useState("");
  const [city, setCity] = useState("");
  const [types, setTypes] = useState<{ slug: string; name: string }[]>([]);
  const [products, setProducts] = useState<{ slug: string; name: string }[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [reach, setReach] = useState<{ push: number; whatsapp: number } | null>(null);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const sb = supabase();
    sb.from("jewelry_types").select("slug, name").order("sort_order").then(({ data }: any) => setTypes((data ?? []) as any[]));
    sb.from("products").select("slug, name").order("name").limit(500).then(({ data }: any) => setProducts((data ?? []) as any[]));
    loadHistory();
  }, []);
  const loadHistory = () =>
    supabase().from("notifications").select("id, kind, title, body, sent_push, sent_whatsapp, channels, created_at")
      .order("created_at", { ascending: false }).limit(15)
      .then(({ data, error }: any) => { if (error) setStatus({ ok: false, text: friendlyError(error.message) }); else setHistory((data ?? []) as any[]); });

  const payload = (dryRun: boolean) => ({
    kind: "custom", dryRun, title, body, url: link === "custom" ? custom : link,
    channels: [push && "push", wa && "whatsapp"].filter(Boolean),
    audience: { mode, interests, segment, product_slug: product || undefined, city: city || undefined },
  });

  const call = async (dryRun: boolean) => {
    setBusy(true); setStatus(null);
    const { data } = await supabase().auth.getSession();
    const res = await fetch("/api/admin/notify", {
      method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token}` },
      body: JSON.stringify(payload(dryRun)),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) setStatus({ ok: false, text: j.error ?? "Failed." });
    else if (dryRun) { setReach(j.reach); setStatus(null); }
    else { setStatus({ ok: true, text: j.message }); setReach(null); setTitle(""); setBody(""); loadHistory(); }
    setBusy(false);
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
      <form onSubmit={(e) => { e.preventDefault(); if (confirm("Send this notification now?")) void call(false); }} className="space-y-5 rounded-3xl border border-line bg-white p-6">
        <div>
          <h1 className="font-serif text-3xl font-bold text-maroon">Send a notification</h1>
          <p className="mt-1 text-sm text-muted">Gold-rate changes and new pieces go out automatically when you save them. Use this for anything else: a festive offer, a reminder, a message to one group.</p>
        </div>
        <label className="block text-sm font-medium">Title
          <input className="field mt-1" maxLength={80} required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Akshaya Tritiya special" />
        </label>
        <label className="block text-sm font-medium">Message
          <textarea className="field mt-1" rows={3} maxLength={300} required value={body} onChange={(e) => setBody(e.target.value)} placeholder="Zero making charges on selected rings this weekend." />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm font-medium">Opens
            <select className="field mt-1" value={link} onChange={(e) => setLink(e.target.value)}>
              {LINKS.map((l) => <option key={l.v} value={l.v}>{l.l}</option>)}
              <option value="custom">A specific page…</option>
            </select>
          </label>
          {link === "custom" && (
            <label className="block text-sm font-medium">Page address
              <input className="field mt-1" value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="/collection/bridal-gold" />
            </label>
          )}
        </div>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Send through</legend>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={push} onChange={(e) => setPush(e.target.checked)} /> Phone notification (push)</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={wa} onChange={(e) => setWa(e.target.checked)} /> WhatsApp (only customers who opted in)</label>
        </fieldset>

        <fieldset className="space-y-3 rounded-2xl bg-cream p-4">
          <legend className="px-1 text-sm font-medium">Who gets it</legend>
          <select className="field" value={mode} onChange={(e) => setMode(e.target.value as Mode)} aria-label="Audience">
            <option value="all">Everyone who follows offers</option>
            <option value="interest">Customers interested in a type of jewellery</option>
            <option value="segment">Customers by what they did</option>
            <option value="product">Customers who showed interest in one piece</option>
          </select>
          {mode === "interest" && (
            <div className="flex flex-wrap gap-2">
              {types.map((t) => {
                const on = interests.includes(t.slug);
                return <button type="button" key={t.slug} aria-pressed={on} onClick={() => setInterests(on ? interests.filter((x) => x !== t.slug) : [...interests, t.slug])}
                  className={`rounded-full border px-3 py-1 text-sm ${on ? "border-maroon bg-maroon text-ivory" : "border-line bg-white"}`}>{t.name}</button>;
              })}
              <p className="w-full text-xs text-muted">Matches profile interests, and pieces they viewed, saved or put in the cart in the last 90 days.</p>
            </div>
          )}
          {mode === "segment" && (
            <select className="field" value={segment} onChange={(e) => setSegment(e.target.value)} aria-label="Segment">
              {SEGMENTS.map((s) => <option key={s.v} value={s.v}>{s.l}</option>)}
            </select>
          )}
          {mode === "product" && (
            <select className="field" value={product} onChange={(e) => setProduct(e.target.value)} aria-label="Piece" required>
              <option value="">Choose a piece…</option>
              {products.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}
            </select>
          )}
          <input className="field" placeholder="Only this city (optional), e.g. Nashik" value={city} onChange={(e) => setCity(e.target.value)} />
          {mode !== "all" && <p className="text-xs text-muted">Targeted messages reach signed-in customers only, and only on topics they follow.</p>}
        </fieldset>

        {reach && (
          <p role="status" className="rounded-xl bg-green-50 p-3 text-sm text-green-900">
            This would reach about {reach.push} device{reach.push === 1 ? "" : "s"} and {reach.whatsapp} WhatsApp contact{reach.whatsapp === 1 ? "" : "s"}.
          </p>
        )}
        {status && <p role="status" className={`text-sm ${status.ok ? "text-green-800" : "text-red-700"}`}>{status.text}</p>}
        <div className="flex flex-wrap gap-3">
          <button type="button" className="btn-ghost" disabled={busy || !(push || wa)} onClick={() => call(true)}>Check how many will get it</button>
          <button className="btn" disabled={busy || !(push || wa)}>{busy ? "Working…" : "Send now"}</button>
        </div>
      </form>

      <section>
        <h2 className="mb-3 font-serif text-2xl font-semibold">Recently sent</h2>
        <ul className="space-y-2">
          {history.map((h) => (
            <li key={h.id} className="rounded-2xl border border-line bg-white p-4 text-sm">
              <p className="font-medium">{h.title}</p>
              <p className="text-muted">{h.body}</p>
              <p className="mt-1 text-xs text-muted">{fmtDate(h.created_at)} · {h.kind.replace("_", " ")} · {h.sent_push} push, {h.sent_whatsapp} WhatsApp</p>
            </li>
          ))}
          {!history.length && <li className="text-sm text-muted">Nothing sent yet.</li>}
        </ul>
      </section>
    </div>
  );
}
