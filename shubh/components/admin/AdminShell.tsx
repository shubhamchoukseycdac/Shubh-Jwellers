"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Toaster from "./Toaster";
import { friendlyError, hasSupabase, keyProblem, supabase } from "@/lib/supabase";

type Status = "loading" | "out" | "denied" | "in";

const NAV = [
  { href: "/admin", label: "Gold rate" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/categories", label: "Categories" },
  { href: "/admin/activity", label: "Customers" },
  { href: "/admin/notify", label: "Notify" },
  { href: "/admin/banners", label: "Banners" },
  { href: "/admin/collections", label: "Collections" },
  { href: "/admin/home", label: "Home sections" },
  { href: "/admin/videos", label: "Customer videos" },
  { href: "/admin/exchange", label: "Exchange stores" },
];

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<Status>("loading");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const path = usePathname();

  useEffect(() => {
    if (!hasSupabase) return;
    const sb = supabase();
    const check = async () => {
      const { data } = await sb.auth.getSession();
      if (!data.session) return setStatus("out");
      // RLS only lets admins read this table, so a row means "is admin".
      const { data: row } = await sb.from("admins").select("user_id").maybeSingle();
      setStatus(row ? "in" : "denied");
    };
    check();
    const { data: sub } = sb.auth.onAuthStateChange(() => { check(); });
    return () => sub.subscription.unsubscribe();
  }, []);

  if (keyProblem)
    return (
      <Box title="Wrong Supabase key">
        <p className="text-sm text-red-800">{keyProblem}</p>
      </Box>
    );

  if (!hasSupabase)
    return (
      <Box title="Connect Supabase first">
        <p className="text-sm text-muted">
          The admin panel needs a database. Add <code>NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
          <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to <code>.env.local</code> and restart the dev server.
        </p>
      </Box>
    );

  if (status === "loading") return <p className="py-32 text-center text-muted">Loading…</p>;

  if (status === "out") {
    const login = async (e: React.FormEvent) => {
      e.preventDefault();
      setBusy(true); setError("");
      const { error } = await supabase().auth.signInWithPassword({ email, password });
      if (error) setError(friendlyError(error.message));
      setBusy(false);
    };
    return (
      <Box title="Admin sign in">
        <form onSubmit={login} className="space-y-3">
          <input className="field" type="email" placeholder="Email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <input className="field" type="password" placeholder="Password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <button className="btn w-full" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
        </form>
      </Box>
    );
  }

  if (status === "denied")
    return (
      <Box title="No admin access">
        <p className="text-sm text-muted">
          You are signed in, but this account is not an admin. In the Supabase SQL editor run:
        </p>
        <pre className="mt-2 overflow-x-auto rounded-lg bg-cream p-3 text-xs">{`insert into admins (user_id)\nselect id from auth.users where email = 'YOUR_EMAIL';`}</pre>
        <button className="btn-ghost mt-4" onClick={() => supabase().auth.signOut()}>Sign out</button>
      </Box>
    );

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <nav className="flex flex-wrap gap-2">
          {NAV.map((n) => {
            const on = n.href === "/admin" ? path === "/admin" : path.startsWith(n.href);
            return (
              <Link key={n.href} href={n.href}
                className={`rounded-full px-4 py-2 text-sm font-medium ${on ? "bg-maroon text-ivory" : "hover:bg-cream"}`}>
                {n.label}
              </Link>
            );
          })}
        </nav>
        <button className="btn-ghost" onClick={() => supabase().auth.signOut()}>Sign out</button>
      </div>
      {children}
      <Toaster />
    </div>
  );
}

function Box({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto my-24 max-w-sm rounded-3xl border border-line bg-white p-7">
      <h1 className="mb-4 font-serif text-3xl font-bold text-maroon">{title}</h1>
      {children}
    </div>
  );
}
