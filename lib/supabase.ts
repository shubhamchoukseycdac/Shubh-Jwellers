import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** True for secret keys: new "sb_secret_..." keys and legacy "service_role" keys. */
function isSecretKey(k?: string): boolean {
  if (!k) return false;
  if (k.startsWith("sb_secret_")) return true;
  try {
    const part = k.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(part)).role === "service_role";
  } catch {
    return false;
  }
}

/** Set when the wrong kind of key was put in .env.local; shown on the admin page. */
export const keyProblem = isSecretKey(key)
  ? "NEXT_PUBLIC_SUPABASE_ANON_KEY contains a secret key. Use the publishable key (starts with sb_publishable_) or the legacy anon key instead, then restart the dev server."
  : null;
if (keyProblem && typeof window === "undefined") console.error(`[supabase] ${keyProblem}`);

export const hasSupabase = Boolean(url && key && !keyProblem);

let client: SupabaseClient | null = null;
export function supabase(): SupabaseClient {
  if (!hasSupabase) throw new Error(keyProblem ?? "Supabase env vars are not set");
  return (client ??= createClient(url!, key!));
}
