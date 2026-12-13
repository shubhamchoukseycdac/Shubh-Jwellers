// SERVER ONLY. Sends web-push and WhatsApp messages and works out who should get them.
import { serviceClient } from "./supabase-server";

export type Channel = "push" | "whatsapp";
export type Topic = "rates" | "new" | "offers" | "admin";

export interface Audience {
  mode: "all" | "interest" | "segment" | "product";
  interests?: string[];                       // jewellery type slugs
  segment?: "abandoned" | "wishlisted" | "purchased";
  product_slug?: string;
  city?: string;
}

export interface Message { title: string; body: string; url?: string; tag?: string }

export const pushConfigured = Boolean(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
export const whatsappConfigured = Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_ID && process.env.WHATSAPP_TEMPLATE);

interface Sub { id: string; user_id: string | null; endpoint: string; p256dh: string; auth: string; topics: string[] }
interface Prof { user_id: string; mobile: string | null; city: string | null; interests: string[]; notify_topics: string[]; whatsapp_opt_in: boolean }
interface Ev { user_id: string | null; kind: string; product_slug: string | null; created_at: string }

const DAY = 86_400_000;

/** Who should receive this message? Targeted audiences only ever reach signed-in customers who opted in. */
export async function resolveRecipients(aud: Audience, topic: Topic) {
  const db = serviceClient();
  const since90 = new Date(Date.now() - 90 * DAY).toISOString();
  const [subsQ, profQ] = await Promise.all([
    db.from("push_subscriptions").select("id, user_id, endpoint, p256dh, auth, topics").limit(20000),
    db.from("profiles").select("user_id, mobile, city, interests, notify_topics, whatsapp_opt_in").limit(20000),
  ]);
  const subs = (subsQ.data ?? []) as unknown as Sub[];
  const profiles = (profQ.data ?? []) as unknown as Prof[];

  let allowed: Set<string> | null = null; // null = everyone

  if (aud.mode !== "all") {
    const [evQ, wishQ, prodQ, ordQ] = await Promise.all([
      db.from("activity_events").select("user_id, kind, product_slug, created_at").gte("created_at", since90).not("user_id", "is", null).limit(20000),
      db.from("wishlist_items").select("user_id, product_slug").limit(20000),
      db.from("products").select("slug, jewelry_types(slug)").limit(5000),
      db.from("orders").select("user_id, status, created_at").in("status", ["paid", "shipped", "delivered"]).limit(20000),
    ]);
    const events = (evQ.data ?? []) as unknown as Ev[];
    const wish = (wishQ.data ?? []) as unknown as { user_id: string; product_slug: string }[];
    const typeOf = new Map<string, string>();
    for (const p of (prodQ.data ?? []) as any[]) typeOf.set(String(p.slug), String((Array.isArray(p.jewelry_types) ? p.jewelry_types[0] : p.jewelry_types)?.slug ?? ""));
    const orders = (ordQ.data ?? []) as unknown as { user_id: string; created_at: string }[];
    const ids = new Set<string>();

    if (aud.mode === "interest") {
      const want = new Set(aud.interests ?? []);
      for (const p of profiles) if (p.interests?.some((i) => want.has(i))) ids.add(p.user_id);
      for (const e of events) if (e.user_id && ["view", "wishlist", "cart_add"].includes(e.kind) && e.product_slug && want.has(typeOf.get(e.product_slug) ?? "")) ids.add(e.user_id);
      for (const w of wish) if (want.has(typeOf.get(w.product_slug) ?? "")) ids.add(w.user_id);
    } else if (aud.mode === "product" && aud.product_slug) {
      for (const e of events) if (e.user_id && e.product_slug === aud.product_slug) ids.add(e.user_id);
      for (const w of wish) if (w.product_slug === aud.product_slug) ids.add(w.user_id);
    } else if (aud.mode === "segment") {
      if (aud.segment === "wishlisted") for (const w of wish) ids.add(w.user_id);
      else if (aud.segment === "purchased") for (const o of orders) ids.add(o.user_id);
      else if (aud.segment === "abandoned") {
        const cutoff = Date.now() - 14 * DAY;
        for (const e of events) {
          if (!e.user_id || !["cart_add", "checkout_start"].includes(e.kind) || +new Date(e.created_at) < cutoff) continue;
          const bought = orders.some((o) => o.user_id === e.user_id && +new Date(o.created_at) >= +new Date(e.created_at) - 3600_000);
          if (!bought) ids.add(e.user_id);
        }
      }
    }
    allowed = ids;
  }

  if (aud.city?.trim()) {
    const c = aud.city.trim().toLowerCase();
    const inCity = new Set(profiles.filter((p) => (p.city ?? "").toLowerCase() === c).map((p) => p.user_id));
    allowed = allowed ? new Set([...allowed].filter((i) => inCity.has(i))) : inCity;
  }

  const wantsTopic = new Map(profiles.map((p) => [p.user_id, (p.notify_topics ?? []).includes(topic)]));
  const okUser = (id: string | null) => (id ? (allowed ? allowed.has(id) : true) && wantsTopic.get(id) !== false : allowed === null);

  const pushSubs = subs.filter((s) => (s.topics ?? []).includes(topic) && okUser(s.user_id));
  const wa = profiles.filter((p) => p.whatsapp_opt_in && p.mobile && (p.notify_topics ?? []).includes(topic) && (allowed ? allowed.has(p.user_id) : true));
  return { pushSubs, whatsapp: wa.map((p) => ({ user_id: p.user_id, mobile: String(p.mobile) })) };
}

async function inBatches<T>(items: T[], size: number, fn: (x: T) => Promise<void>) {
  for (let i = 0; i < items.length; i += size) await Promise.all(items.slice(i, i + size).map(fn));
}

export async function sendPush(subs: Sub[], m: Message): Promise<number> {
  if (!pushConfigured || !subs.length) return 0;
  const mod: any = await import("web-push");
  const wp = mod.default ?? mod;
  wp.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:admin@example.com", process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!, process.env.VAPID_PRIVATE_KEY!);
  const payload = JSON.stringify({ title: m.title, body: m.body, url: m.url || "/", icon: "/icons/icon-192.png", tag: m.tag });
  const dead: string[] = [];
  let sent = 0;
  await inBatches(subs, 25, async (s) => {
    try {
      await wp.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 86400 });
      sent++;
    } catch (e: any) {
      if (e?.statusCode === 404 || e?.statusCode === 410) dead.push(s.id); // the customer removed the permission
    }
  });
  if (dead.length) await serviceClient().from("push_subscriptions").delete().in("id", dead);
  return sent;
}

/**
 * WhatsApp Business Cloud API. Messages a business starts must use a template that Meta approved:
 * the template needs three variables: {{1}} headline, {{2}} message, {{3}} link.
 */
/** WhatsApp template variables cannot contain line breaks, so the lines are joined with " | ". */
const oneLine = (t: string) => t.replace(/\s*\n+\s*/g, " | ").replace(/\s{2,}/g, " ").replace(/( \| )+$/, "").trim();

export async function sendWhatsApp(recipients: { mobile: string }[], m: Message, origin: string): Promise<number> {
  if (!whatsappConfigured || !recipients.length) return 0;
  const url = `https://graph.facebook.com/v21.0/${process.env.WHATSAPP_PHONE_ID}/messages`;
  const link = m.url ? (m.url.startsWith("http") ? m.url : origin + m.url) : origin;
  let sent = 0;
  await inBatches(recipients, 10, async (r) => {
    const to = r.mobile.replace(/\D/g, "").slice(-10);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          messaging_product: "whatsapp", to: `91${to}`, type: "template",
          template: {
            name: process.env.WHATSAPP_TEMPLATE, language: { code: process.env.WHATSAPP_TEMPLATE_LANG || "en" },
            components: [{ type: "body", parameters: [m.title, m.body, link].map((text) => ({ type: "text", text: oneLine(text).slice(0, 900) })) }],
          },
        }),
      });
      if (res.ok) sent++;
    } catch { /* one bad number must not stop the rest */ }
  });
  return sent;
}

/** A short push to every admin device that turned alerts on (payment problems, new return requests). */
export async function notifyAdmins(title: string, body: string, url = "/admin") {
  try {
    if (!pushConfigured) return;
    const db = serviceClient();
    const { data: admins } = await db.from("admins").select("user_id");
    const ids = new Set(((admins ?? []) as any[]).map((a) => String(a.user_id)));
    const { data } = await db.from("push_subscriptions").select("id, user_id, endpoint, p256dh, auth, topics").limit(5000);
    const subs = ((data ?? []) as unknown as Sub[]).filter((s) => s.user_id && ids.has(s.user_id) && (s.topics ?? []).includes("admin"));
    await sendPush(subs, { title, body, url });
  } catch { /* alerts are best-effort */ }
}
