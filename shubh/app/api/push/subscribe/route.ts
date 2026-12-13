import { serviceClient, userFromRequest } from "@/lib/supabase-server";

const ALLOWED = ["rates", "new", "offers", "admin"];
const fail = (error: string, status = 400) => Response.json({ error }, { status });

export async function POST(req: Request) {
  if (!process.env.SUPABASE_SECRET_KEY) return fail("Not configured.", 503);
  const b = await req.json().catch(() => null);
  const sub = b?.subscription;
  if (!sub?.endpoint || !sub?.keys?.p256dh || !sub?.keys?.auth) return fail("Invalid subscription.");
  if (!/^https:\/\//.test(String(sub.endpoint)) || String(sub.endpoint).length > 1000) return fail("Invalid subscription.");

  const user = await userFromRequest(req); // optional: guests may subscribe too
  const db = serviceClient();
  if (b.link) {
    // a device subscribed as a guest, then the customer signed in: attach it to the account, keep the topics
    if (!user) return fail("Sign in first.", 401);
    const { error: e } = await db.from("push_subscriptions").update({ user_id: user.id }).eq("endpoint", String(sub.endpoint));
    return e ? fail("Could not save.", 500) : Response.json({ ok: true });
  }
  let topics: string[] = Array.isArray(b.topics) ? b.topics.filter((t: unknown) => typeof t === "string" && ALLOWED.includes(t)) : ["rates", "new", "offers"];
  if (topics.includes("admin")) {
    const { data } = user ? await db.from("admins").select("user_id").eq("user_id", user.id).maybeSingle() : { data: null };
    if (!data) topics = topics.filter((t) => t !== "admin");
  }
  const { error } = await db.from("push_subscriptions").upsert(
    { endpoint: String(sub.endpoint), p256dh: String(sub.keys.p256dh), auth: String(sub.keys.auth), topics, user_id: user?.id ?? null },
    { onConflict: "endpoint" },
  );
  return error ? fail("Could not save.", 500) : Response.json({ ok: true });
}

export async function DELETE(req: Request) {
  if (!process.env.SUPABASE_SECRET_KEY) return fail("Not configured.", 503);
  const b = await req.json().catch(() => null);
  if (!b?.endpoint) return fail("Missing endpoint.");
  await serviceClient().from("push_subscriptions").delete().eq("endpoint", String(b.endpoint));
  return Response.json({ ok: true });
}
