"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ShoppingBag, User } from "lucide-react";
import { useCart } from "./cart";
import { hasSupabase, supabase } from "@/lib/supabase";

export default function HeaderActions() {
  const { count } = useCart();
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    if (!hasSupabase) return;
    const sb = supabase();
    sb.auth.getSession().then(({ data }) => setSignedIn(Boolean(data.session)));
    const { data: sub } = sb.auth.onAuthStateChange((_e, s) => setSignedIn(Boolean(s)));
    return () => sub.subscription.unsubscribe();
  }, []);

  return (
    <div className="flex items-center gap-1">
      {hasSupabase && (
        <Link href={signedIn ? "/orders" : "/login"} className="flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium hover:bg-cream">
          <User size={18} /> <span className="hidden sm:inline">{signedIn ? "My orders" : "Sign in"}</span>
        </Link>
      )}
      <Link href="/cart" aria-label={`Cart, ${count} items`} className="relative rounded-full p-2 hover:bg-cream">
        <ShoppingBag size={20} />
        {count > 0 && (
          <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-maroon px-1 text-[11px] font-semibold text-gold-light">
            {count}
          </span>
        )}
      </Link>
    </div>
  );
}
