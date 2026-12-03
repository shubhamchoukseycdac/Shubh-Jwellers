import { notifyAdmins } from "@/lib/notify-server";
import { serviceClient, userFromRequest } from "@/lib/supabase-server";

// A customer's payment or checkout failed. Record it for customer care and alert the admins.
export async function POST(req: Request) {
  const user = await userFromRequest(req);
  if (!user || !process.env.SUPABASE_SECRET_KEY) return Response.json({ error: "unauthorized" }, { status: 401 });
  const b = await req.json().catch(() => null);
  const kind = b?.kind === "payment_failed" ? "payment_failed" : "checkout_error";
  const message = String(b?.message ?? "").slice(0, 300);
  const db = serviceClient();
  await db.from("activity_events").insert({
    kind, user_id: user.id, meta: { message, stage: String(b?.stage ?? "").slice(0, 20), order_id: b?.order_id ?? null, payment_id: b?.payment_id ?? null, code: b?.code ?? null },
  });
  const { data: p } = await db.from("profiles").select("full_name, mobile").eq("user_id", user.id).maybeSingle();
  const who = (p as any)?.full_name || user.email || "A customer";
  await notifyAdmins(kind === "payment_failed" ? "Payment problem" : "Checkout problem", `${who}: ${message || "something went wrong"}`, "/admin/activity");
  return Response.json({ ok: true });
}
