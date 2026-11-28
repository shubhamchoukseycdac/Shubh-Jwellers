"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { friendlyError, hasSupabase, keyProblem, supabase } from "@/lib/supabase";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  if (keyProblem || !hasSupabase)
    return <p className="py-32 text-center text-muted">{keyProblem ?? "Sign-in needs Supabase to be connected."}</p>;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setMsg(null);
    const sb = supabase();
    const next = new URLSearchParams(window.location.search).get("next");
    // only allow same-site redirects
    const dest = next && next.startsWith("/") && !next.startsWith("//") ? next : "/orders";

    if (mode === "in") {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) setMsg({ ok: false, text: friendlyError(error.message) });
      else router.push(dest);
    } else {
      const { data, error } = await sb.auth.signUp({ email, password });
      if (error) setMsg({ ok: false, text: friendlyError(error.message) });
      else if (data.session) router.push(dest);
      else setMsg({ ok: true, text: "Account created. Check your email to confirm, then sign in." });
    }
    setBusy(false);
  };

  return (
    <div className="mx-auto my-20 max-w-sm rounded-3xl border border-line bg-white p-7">
      <h1 className="font-serif text-3xl font-bold text-maroon">{mode === "in" ? "Welcome back" : "Create your account"}</h1>
      <form onSubmit={submit} className="mt-5 space-y-3">
        <input className="field" type="email" required placeholder="Email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className="field" type="password" required minLength={6} placeholder="Password (min 6 characters)"
          autoComplete={mode === "in" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} />
        {msg && <p role="status" className={`text-sm ${msg.ok ? "text-green-800" : "text-red-700"}`}>{msg.text}</p>}
        <button className="btn w-full" disabled={busy}>{busy ? "Please wait…" : mode === "in" ? "Sign in" : "Sign up"}</button>
      </form>
      <button className="mt-4 text-sm text-maroon underline" onClick={() => { setMode(mode === "in" ? "up" : "in"); setMsg(null); }}>
        {mode === "in" ? "New here? Create an account" : "Already have an account? Sign in"}
      </button>
      <p className="mt-6 text-xs text-muted"><Link href="/shop" className="underline">Continue browsing</Link></p>
    </div>
  );
}
