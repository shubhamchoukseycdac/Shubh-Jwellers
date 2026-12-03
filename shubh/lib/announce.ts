import { supabase } from "./supabase";

/** Asks the server to notify customers (push / WhatsApp). Only a signed-in admin is allowed to call it. */
export async function announce(
  kind: "gold_rate" | "new_product" | "new_collection",
  payload: Record<string, string> = {},
): Promise<{ ok: boolean; message: string }> {
  try {
    const { data } = await supabase().auth.getSession();
    const token = data.session?.access_token;
    if (!token) return { ok: false, message: "Not signed in." };
    const res = await fetch("/api/admin/notify", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ kind, ...payload }),
    });
    const j = await res.json().catch(() => ({}));
    return { ok: res.ok, message: j.message ?? j.error ?? (res.ok ? "Sent." : "Could not send.") };
  } catch {
    return { ok: false, message: "Could not reach the server." };
  }
}
