// SERVER ONLY. Never import this from a component marked "use client".
// It uses the Supabase SECRET key, which bypasses all security rules.
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const secret = process.env.SUPABASE_SECRET_KEY; // note: NO "NEXT_PUBLIC_" prefix

export const checkoutConfigured = Boolean(
  url && anon && secret && process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET,
);

/** Full-access client for trusted server code (creating/confirming orders). */
export function serviceClient() {
  if (!url || !secret) throw new Error("SUPABASE_SECRET_KEY is not set");
  return createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
}

/** Identify the logged-in customer from the "Authorization: Bearer <token>" header. */
export async function userFromRequest(req: Request) {
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!url || !anon || !token) return null;
  const { data } = await createClient(url, anon).auth.getUser(token);
  return data.user ?? null;
}

/** The signed-in customer, but only if they are also an admin. */
export async function adminFromRequest(req: Request) {
  const user = await userFromRequest(req);
  if (!user) return null;
  const { data } = await serviceClient().from("admins").select("user_id").eq("user_id", user.id).maybeSingle();
  return data ? user : null;
}
