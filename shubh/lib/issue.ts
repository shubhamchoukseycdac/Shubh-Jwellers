"use client";
import { supabase } from "./supabase";

/**
 * Tells the Shubh team that a customer hit a problem while paying, so customer care can reach out.
 * This is support, not tracking: it is sent even without personalisation consent, and only for failures.
 */
export async function reportIssue(kind: "payment_failed" | "checkout_error", message: string, extra: Record<string, unknown> = {}) {
  try {
    const { data } = await supabase().auth.getSession();
    const token = data.session?.access_token;
    if (!token) return;
    await fetch("/api/checkout/issue", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ kind, message: message.slice(0, 300), ...extra }),
    });
  } catch { /* never block the customer */ }
}
