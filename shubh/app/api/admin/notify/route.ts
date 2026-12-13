import { goldRateMessage } from "@/lib/rate-message";
import {
  pushConfigured, resolveRecipients, sendPush, sendWhatsApp, whatsappConfigured,
  type Audience, type Channel, type Message, type Topic,
} from "@/lib/notify-server";
import { adminFromRequest, checkoutConfigured, serviceClient } from "@/lib/supabase-server";

const fail = (error: string, status = 400) => Response.json({ error }, { status });
const str = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);

export async function POST(req: Request) {
  if (!checkoutConfigured && !process.env.SUPABASE_SECRET_KEY) return fail("Server is not configured (SUPABASE_SECRET_KEY missing).", 503);
  const admin = await adminFromRequest(req);
  if (!admin) return fail("Admins only.", 403);

  const b = await req.json().catch(() => null);
  if (!b) return fail("Bad request.");
  const kind = str(b.kind, 20);
  const origin = new URL(req.url).origin;
  let msg: Message; let topic: Topic = "offers"; let audience: Audience = { mode: "all" };
  let channels: Channel[] = ["push", "whatsapp"];

  // Read straight from the database (not the 5-minute site cache) so the message always has the latest numbers.
  const db = serviceClient();
  if (kind === "gold_rate") {
    const { data } = await db.from("gold_history").select("rate_date, r24, r22, r20, r18").order("rate_date", { ascending: false }).limit(2);
    const rows = (data ?? []) as any[];
    if (!rows.length) return fail("No gold rates saved yet.", 404);
    const num = (r: any) => ({ r24: Number(r.r24), r22: Number(r.r22), r20: Number(r.r20), r18: Number(r.r18) });
    // If today's rate was not re-entered (price unchanged), the newest row is an older day: send it as "steady", not as a stale move.
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
    const stale = String(rows[0].rate_date).slice(0, 10) < today;
    msg = goldRateMessage(num(rows[0]), stale ? num(rows[0]) : rows[1] ? num(rows[1]) : null);
    topic = "rates";
  } else if (kind === "new_product") {
    const { data } = await db.from("products").select("slug, name, karat, weight_g").eq("slug", str(b.slug, 120)).maybeSingle();
    const p = data as any;
    if (!p) return fail("Product not found.", 404);
    msg = { title: "New at Shubh", body: `${p.name} · ${p.karat}K, ${Number(p.weight_g)} g. Be the first to see it.`, url: `/product/${p.slug}` };
    topic = "new";
  } else if (kind === "new_collection") {
    const { data } = await db.from("collections").select("slug, name, description").eq("slug", str(b.slug, 120)).maybeSingle();
    const c = data as any;
    if (!c) return fail("Collection not found.", 404);
    msg = { title: `New collection: ${c.name}`, body: c.description || "Explore our newly launched collection.", url: `/collection/${c.slug}` };
    topic = "new";
  } else if (kind === "custom") {
    msg = { title: str(b.title, 80), body: str(b.body, 300), url: str(b.url, 300) || "/" };
    if (!msg.title || !msg.body) return fail("Add a title and a message.");
    if (msg.url && !msg.url.startsWith("/") && !/^https?:\/\//.test(msg.url)) return fail("The link must start with / or https://");
    const a = b.audience ?? {};
    audience = {
      mode: ["all", "interest", "segment", "product"].includes(a.mode) ? a.mode : "all",
      interests: Array.isArray(a.interests) ? a.interests.map((x: unknown) => str(x, 60)).slice(0, 20) : undefined,
      segment: ["abandoned", "wishlisted", "purchased"].includes(a.segment) ? a.segment : undefined,
      product_slug: a.product_slug ? str(a.product_slug, 120) : undefined,
      city: a.city ? str(a.city, 60) : undefined,
    };
    channels = Array.isArray(b.channels) ? b.channels.filter((c: unknown): c is Channel => c === "push" || c === "whatsapp") : [];
    if (!channels.length) return fail("Choose push, WhatsApp or both.");
  } else return fail("Unknown notification type.");

  const r = await resolveRecipients(audience, topic);
  const reach = { push: channels.includes("push") ? r.pushSubs.length : 0, whatsapp: channels.includes("whatsapp") ? r.whatsapp.length : 0 };
  if (b.dryRun) return Response.json({ ok: true, reach, pushConfigured, whatsappConfigured, preview: { title: msg.title, body: msg.body } });

  let sentPush = 0, sentWa = 0;
  const notes: string[] = [];
  if (channels.includes("push")) {
    if (pushConfigured) sentPush = await sendPush(r.pushSubs, msg); else notes.push("Push is not set up yet (add the VAPID keys).");
  }
  if (channels.includes("whatsapp")) {
    if (whatsappConfigured) sentWa = await sendWhatsApp(r.whatsapp, msg, origin); else notes.push("WhatsApp is not set up yet (add the WhatsApp Cloud API keys).");
  }
  await db.from("notifications").insert({
    kind, title: msg.title, body: msg.body, url: msg.url ?? null, audience, channels, sent_push: sentPush, sent_whatsapp: sentWa, created_by: admin.id,
  });
  const message = `Notified ${sentPush} device${sentPush === 1 ? "" : "s"} and ${sentWa} WhatsApp contact${sentWa === 1 ? "" : "s"}.${notes.length ? " " + notes.join(" ") : ""}`;
  return Response.json({ ok: true, message, sentPush, sentWhatsApp: sentWa, reach });
}