"use client";
import { useEffect, useState } from "react";
import { hasSupabase, supabase } from "./supabase";

export interface SessionUser { id: string; email: string; meta: Record<string, any> }

// One shared copy of "who is signed in", so ten heart buttons don't each ask Supabase.
let current: SessionUser | null | undefined; // undefined = not known yet
let started = false;
const subs = new Set<(u: SessionUser | null) => void>();

const toUser = (s: any): SessionUser | null =>
  s?.user ? { id: s.user.id, email: s.user.email ?? "", meta: s.user.user_metadata ?? {} } : null;

function publish(u: SessionUser | null) {
  current = u;
  subs.forEach((f) => f(u));
}

function start() {
  if (started || !hasSupabase) return;
  started = true;
  const sb = supabase();
  sb.auth.getSession().then(({ data }: any) => publish(toUser(data.session)));
  sb.auth.onAuthStateChange((_e: any, s: any) => publish(toUser(s)));
}

export const peekUser = () => current ?? null;

/** undefined while loading, null when signed out. */
export function useUser(): SessionUser | null | undefined {
  const [u, setU] = useState<SessionUser | null | undefined>(hasSupabase ? current : null);
  useEffect(() => {
    if (!hasSupabase) { setU(null); return; }
    start();
    subs.add(setU);
    setU(current);
    return () => { subs.delete(setU); };
  }, []);
  return u;
}

export function onUserChange(f: (u: SessionUser | null) => void): () => void {
  if (hasSupabase) start();
  subs.add(f);
  if (current !== undefined) f(current);
  return () => { subs.delete(f); };
}
