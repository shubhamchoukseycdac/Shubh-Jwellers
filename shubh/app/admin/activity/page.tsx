"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, MessageCircle, Phone } from "lucide-react";
import BrandLoader from "@/components/BrandLoader";
import { abandoned, issues, productStats, topSearches, waLink, warmLeads, type Ev, type Ord, type Prof, type Wish } from "@/lib/activity";
import { fmtDate } from "@/lib/order-ui";
import { currentSubscription, disablePush, enablePush } from "@/lib/push";
import { friendlyError, supabase } from "@/lib/supabase";

const VERB: Record<string, string> = {
  view: "Viewed", search: "Searched", wishlist: "Saved", cart_add: "Added to cart", cart_remove: "Removed from cart",
  checkout_start: "Opened checkout", payment_failed: "Payment problem", checkout_error: "Checkout problem",
};

const ago = (iso: string) => {
  const m = Math.max(1, Math.round((Date.now() - +new Date(iso)) / 60000));
  return m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`;
};

export default function ActivityAdmin() {
  const [events, setEvents] = useState<Ev[] | null>(null);
  const [profiles, setProfiles] = useState<Prof[]>([]);
  const [orders, setOrders] = useState<Ord[]>([]);
  const [wish, setWish] = useState<Wish[]>([]);
  const [names, setNames] = useState<Map<string, string>>(new Map());
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [alerts, setAlerts] = useState(false);
  const [alertMsg, setAlertMsg] = useState("");

  const load = useCallback(async () => {
    const sb = supabase();
    const since = new Date(Date.now() - 30 * 86_400_000).toISOString();
    const [e, p, o, w, pr] = await Promise.all([
      sb.from("activity_events").select("id, user_id, anon_id, kind, product_slug, query, meta, created_at").gte("created_at", since).order("created_at", { ascending: false }).limit(5000),
      sb.from("profiles").select("user_id, full_name, mobile, email, city, state, interests, gender, dob, whatsapp_opt_in, tracking_consent, created_at").limit(3000),
      sb.from("orders").select("user_id, status, created_at").gte("created_at", since).limit(3000),
      sb.from("wishlist_items").select("user_id, product_slug, created_at").limit(5000),
      sb.from("products").select("slug, name").limit(2000),
    ]);
    const bad = e.error ?? p.error ?? o.error ?? w.error;
    if (bad) setError(friendlyError(bad.message));
    setEvents((e.data ?? []) as unknown as Ev[]);
    setProfiles((p.data ?? []) as unknown as Prof[]);
    setOrders((o.data ?? []) as unknown as Ord[]);
    setWish((w.data ?? []) as unknown as Wish[]);
    setNames(new Map(((pr.data ?? []) as any[]).map((x) => [String(x.slug), String(x.name)])));
  }, []);
  useEffect(() => { void load(); currentSubscription().then((s) => setAlerts(Boolean(s))).catch(() => undefined); }, [load]);

  const prof = useMemo(() => new Map(profiles.map((p) => [p.user_id, p])), [profiles]);
  const d = useMemo(() => {
    const ev = events ?? [];
    const ab = abandoned(ev, orders);
    const warm = warmLeads(ev, wish, orders, new Set(ab.map((a) => a.user_id)));
    const count = (k: string) => ev.filter((e) => e.kind === k).length;
    return {
      ab, warm, issues: issues(ev), stats: productStats(ev, wish).slice(0, 10), searches: topSearches(ev),
      tiles: [["Views", count("view")], ["Searches", count("search")], ["Saved", count("wishlist")], ["Added to cart", count("cart_add")]] as [string, number][],
    };
  }, [events, orders, wish]);

  const name = (s: string | null) => (s && names.get(s)) || s || "";
  const who = (id: string | null) => { const p = id ? prof.get(id) : undefined; return p?.full_name || p?.email || (id ? "Customer" : "Visitor"); };
  const contact = (id: string, msg: string) => {
    const p = prof.get(id);
    const wa = waLink(p?.mobile, msg);
    return (
      <span className="flex gap-2">
        {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-900"><MessageCircle size={13} />WhatsApp</a>}
        {p?.mobile && <a href={`tel:+91${p.mobile}`} className="inline-flex items-center gap-1 rounded-full bg-cream px-3 py-1 text-xs font-medium"><Phone size={13} />Call</a>}
        {!p?.mobile && <span className="text-xs text-muted">No mobile saved</span>}
      </span>
    );
  };

  const customers = profiles.filter((p) => !q || `${p.full_name} ${p.email} ${p.mobile} ${p.city}`.toLowerCase().includes(q.toLowerCase()));
  const timeline = (uid: string) => (events ?? []).filter((e) => e.user_id === uid).slice(0, 25);

  if (events === null) return <BrandLoader label="Loading activity" />;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl font-bold text-maroon">Customers &amp; activity</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">The last 30 days. Only customers who agreed to personalisation appear here (plus payment problems, which are always recorded so we can help). Use it to help customers, not to pressure them.</p>
        </div>
        <div className="text-right">
          <button className="btn-ghost" onClick={async () => {
            if (alerts) { await disablePush(); setAlerts(false); setAlertMsg("Alerts are off on this device."); }
            else { const r = await enablePush(["admin"]); setAlerts(r.ok); setAlertMsg(r.ok ? "You will get an alert on this device when a payment fails or a return is requested." : r.message); }
          }}>{alerts ? "Turn off alerts on this device" : "Get alerts on this device"}</button>
          {alertMsg && <p role="status" className="mt-1 max-w-xs text-xs text-muted">{alertMsg}</p>}
        </div>
      </div>
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {d.tiles.map(([k, n]) => (
          <div key={k} className="rounded-2xl border border-line bg-white p-4"><p className="text-xs text-muted">{k}</p><p className="font-serif text-3xl font-bold text-maroon tabular-nums">{n}</p></div>
        ))}
      </div>

      <section>
        <h2 className="mb-3 flex items-center gap-2 font-serif text-2xl font-semibold"><AlertTriangle size={20} className="text-red-700" /> Needs attention <span className="text-sm font-normal text-muted">({d.issues.length})</span></h2>
        <ul className="space-y-2">
          {d.issues.slice(0, 15).map((e, i) => (
            <li key={i} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50/60 p-4 text-sm">
              <span>
                <b>{e.kind === "payment_failed" ? "Payment problem" : "Checkout problem"}</b> · {who(e.user_id)} · <span className="text-muted">{ago(e.created_at)}</span>
                <span className="block text-xs text-muted">{e.meta?.message}{e.meta?.stage ? ` (${e.meta.stage})` : ""}{e.meta?.payment_id ? ` · payment ${e.meta.payment_id}` : ""}</span>
              </span>
              {e.user_id && contact(e.user_id, `Hi ${who(e.user_id)}, this is Shubh Jewellers. We saw your payment did not go through. Can we help you complete your order?`)}
            </li>
          ))}
          {!d.issues.length && <li className="text-sm text-muted">No payment or checkout problems in the last 14 days.</li>}
        </ul>
      </section>

      <section>
        <h2 className="mb-3 font-serif text-2xl font-semibold">Started buying, did not finish <span className="text-sm font-normal text-muted">({d.ab.length})</span></h2>
        <div className="overflow-x-auto rounded-2xl border border-line bg-white">
          <table className="w-full text-sm">
            <thead className="bg-cream text-left text-xs text-muted"><tr><th className="p-3">Customer</th><th className="p-3">Left in cart</th><th className="p-3">Got as far as</th><th className="p-3">Last seen</th><th className="p-3">Follow up</th></tr></thead>
            <tbody>
              {d.ab.map((l) => (
                <tr key={l.user_id} className="border-t border-line align-top">
                  <td className="p-3 font-medium">{who(l.user_id)}<span className="block text-xs font-normal text-muted">{prof.get(l.user_id)?.city ?? ""}</span></td>
                  <td className="p-3">{l.slugs.map((s) => name(s)).join(", ") || "—"}</td>
                  <td className="p-3">{l.reachedCheckout ? "Checkout" : "Cart"}</td>
                  <td className="p-3 whitespace-nowrap">{ago(l.last)}</td>
                  <td className="p-3">{contact(l.user_id, `Hi ${who(l.user_id)}, this is Shubh Jewellers. You were looking at ${l.slugs.map((s) => name(s)).join(", ") || "our jewellery"}. Happy to answer any questions or help you with the purchase.`)}</td>
                </tr>
              ))}
              {!d.ab.length && <tr><td colSpan={5} className="p-6 text-center text-muted">No unfinished purchases right now.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="mb-3 font-serif text-2xl font-semibold">Interested customers <span className="text-sm font-normal text-muted">({d.warm.length})</span></h2>
        <div className="overflow-x-auto rounded-2xl border border-line bg-white">
          <table className="w-full text-sm">
            <thead className="bg-cream text-left text-xs text-muted"><tr><th className="p-3">Customer</th><th className="p-3">Interested in</th><th className="p-3">Why</th><th className="p-3">Follow up</th></tr></thead>
            <tbody>
              {d.warm.slice(0, 25).map((w) => (
                <tr key={w.user_id} className="border-t border-line align-top">
                  <td className="p-3 font-medium">{who(w.user_id)}</td>
                  <td className="p-3">{name(w.slug)}</td>
                  <td className="p-3 text-muted">{w.why}</td>
                  <td className="p-3">{contact(w.user_id, `Hi ${who(w.user_id)}, this is Shubh Jewellers. Thank you for your interest in ${name(w.slug)}. Would you like more details, or to see it at a store?`)}</td>
                </tr>
              ))}
              {!d.warm.length && <tr><td colSpan={4} className="p-6 text-center text-muted">Nobody yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid gap-8 lg:grid-cols-[1.6fr_1fr]">
        <section>
          <h2 className="mb-3 font-serif text-2xl font-semibold">Most wanted pieces</h2>
          <div className="overflow-x-auto rounded-2xl border border-line bg-white">
            <table className="w-full text-sm tabular-nums">
              <thead className="bg-cream text-left text-xs text-muted"><tr><th className="p-3">Piece</th><th className="p-3">Views</th><th className="p-3">Saved</th><th className="p-3">In cart</th><th className="p-3">People</th></tr></thead>
              <tbody>
                {d.stats.map((s) => <tr key={s.slug} className="border-t border-line"><td className="p-3 font-sans font-medium">{name(s.slug)}</td><td className="p-3">{s.views}</td><td className="p-3">{s.saves}</td><td className="p-3">{s.carts}</td><td className="p-3">{s.people}</td></tr>)}
                {!d.stats.length && <tr><td colSpan={5} className="p-6 text-center text-muted">No activity yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
        <section>
          <h2 className="mb-3 font-serif text-2xl font-semibold">What people search for</h2>
          <ul className="divide-y divide-line rounded-2xl border border-line bg-white text-sm">
            {d.searches.map((s) => <li key={s.q} className="flex justify-between p-3"><span>{s.q}</span><span className="tabular-nums text-muted">{s.n}</span></li>)}
            {!d.searches.length && <li className="p-4 text-muted">No searches yet.</li>}
          </ul>
        </section>
      </div>

      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-serif text-2xl font-semibold">Customers <span className="text-sm font-normal text-muted">({profiles.length})</span></h2>
          <input className="field max-w-xs" placeholder="Search name, mobile, city" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search customers" />
        </div>
        <ul className="space-y-2">
          {customers.slice(0, 40).map((p) => (
            <li key={p.user_id} className="rounded-2xl border border-line bg-white">
              <button className="flex w-full flex-wrap items-center justify-between gap-2 p-4 text-left" onClick={() => setOpen(open === p.user_id ? null : p.user_id)} aria-expanded={open === p.user_id}>
                <span><span className="font-medium">{p.full_name || p.email}</span><span className="block text-xs text-muted">{[p.mobile, p.city, p.state].filter(Boolean).join(" · ") || "No details yet"}</span></span>
                <span className="text-xs text-muted">{p.tracking_consent ? "Personalisation on" : "Personalisation off"}{p.whatsapp_opt_in ? " · WhatsApp ok" : ""}</span>
              </button>
              {open === p.user_id && (
                <div className="space-y-3 border-t border-line p-4 text-sm">
                  <dl className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
                    <div><dt className="inline text-muted">Email: </dt><dd className="inline">{p.email}</dd></div>
                    <div><dt className="inline text-muted">Gender: </dt><dd className="inline">{p.gender || "—"}</dd></div>
                    <div><dt className="inline text-muted">Born: </dt><dd className="inline">{p.dob ? fmtDate(p.dob) : "—"}</dd></div>
                    <div><dt className="inline text-muted">Likes: </dt><dd className="inline">{(p.interests ?? []).join(", ") || "—"}</dd></div>
                  </dl>
                  {contact(p.user_id, `Hi ${p.full_name || ""}, this is Shubh Jewellers. How can we help you today?`)}
                  <ul className="divide-y divide-line rounded-xl bg-cream text-xs">
                    {timeline(p.user_id).map((e, i) => (
                      <li key={i} className="flex justify-between gap-3 p-2.5">
                        <span>{VERB[e.kind] ?? e.kind} {e.kind === "search" ? `“${e.query}”` : name(e.product_slug)}</span>
                        <span className="shrink-0 text-muted">{ago(e.created_at)}</span>
                      </li>
                    ))}
                    {!timeline(p.user_id).length && <li className="p-3 text-muted">No recorded activity.</li>}
                  </ul>
                </div>
              )}
            </li>
          ))}
          {!customers.length && <li className="text-sm text-muted">No customers match.</li>}
        </ul>
      </section>
    </div>
  );
}
