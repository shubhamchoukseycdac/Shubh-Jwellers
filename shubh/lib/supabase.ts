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

// Never wait forever: a blocked or paused database should fail fast (and the shop falls back
// to sample data) instead of leaving the page spinning.
// On the server, successful reads are also cached for 5 minutes, so most page views never wait
// for the database. Saving in the admin panel clears this cache (see /api/revalidate).
const timeoutFetch: typeof fetch = (input, init) => {
  const server = typeof window === "undefined";
  return fetch(input, {
    ...init,
    signal: init?.signal ?? AbortSignal.timeout(server ? 5000 : 15000),
    ...(server ? ({ next: { revalidate: 300 } } as RequestInit) : {}),
  });
};

let client: SupabaseClient | null = null;
export function supabase(): SupabaseClient {
  if (!hasSupabase) throw new Error(keyProblem ?? "Supabase env vars are not set");
  return (client ??= createClient(url!, key!, { global: { fetch: timeoutFetch } }));
}

/** Turns vague browser errors into something you can act on. */
export function friendlyError(message: string): string {
  if (/failed to fetch|networkerror|load failed|timeout|timed out|aborted/i.test(message))
    return "Can't reach the database. Check your internet or DNS, that the Supabase project is not paused, and that NEXT_PUBLIC_SUPABASE_URL is correct. (" + message + ")";
  if (/invalid api key|apikey/i.test(message))
    return "Supabase rejected the key. Use the publishable key in NEXT_PUBLIC_SUPABASE_ANON_KEY and redeploy or restart. (" + message + ")";
  if (/email not confirmed/i.test(message))
    return "Please confirm your email first (check your inbox), or turn off \"Confirm email\" in Supabase while testing.";
  if (/relation .* does not exist|could not find the table|schema cache/i.test(message))
    return "A database table is missing. Run supabase/enhancements.sql once in the Supabase SQL editor, then try again. (" + message + ")";
  return message;
}
