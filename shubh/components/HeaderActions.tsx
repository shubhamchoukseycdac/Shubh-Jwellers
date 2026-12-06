"use client";
import Link from "next/link";
import { Gem, Heart, ShoppingBag, Store, User } from "lucide-react";
import { useCart } from "./cart";
import { useWishlist } from "@/lib/wishlist";
import { useUser } from "@/lib/session";
import { hasSupabase } from "@/lib/supabase";

const icon = "relative grid h-10 w-10 place-items-center rounded-full text-ink transition hover:bg-cream hover:text-maroon";
const badge = "absolute -right-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-maroon px-1 text-[10px] font-semibold text-gold-light";

/** Diamond, nearest store, wishlist, profile and cart: one icon row, like a jeweller's app. */
export default function HeaderActions() {
  const { count } = useCart();
  const wish = useWishlist();
  const signedIn = Boolean(useUser());

  return (
    <div className="flex items-center gap-0.5 sm:gap-1">
      <Link href="/shop?q=diamond" aria-label="Diamond jewellery" title="Diamond jewellery" className={`${icon} hidden md:grid`}>
        <Gem size={21} strokeWidth={1.6} />
      </Link>
      <Link href="/exchange" aria-label="Find a store near you" title="Find a store near you" className={`${icon} hidden md:grid`}>
        <Store size={21} strokeWidth={1.6} />
      </Link>
      <Link href="/account?tab=wishlist" aria-label={`Wishlist, ${wish.slugs.length} saved`} title="Your wishlist" className={icon}>
        <Heart size={21} strokeWidth={1.6} />
        {wish.slugs.length > 0 && <span className={badge}>{wish.slugs.length}</span>}
      </Link>
      {hasSupabase && (
        <Link href={signedIn ? "/account?tab=profile" : "/login?next=/account"} aria-label={signedIn ? "Your account" : "Sign in"} title={signedIn ? "Your account" : "Sign in"} className={icon}>
          <User size={21} strokeWidth={1.6} />
          {signedIn && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-ivory" />}
        </Link>
      )}
      <Link href="/cart" aria-label={`Cart, ${count} items`} title="Your cart" className={icon}>
        <ShoppingBag size={21} strokeWidth={1.6} />
        {count > 0 && <span className={badge}>{count}</span>}
      </Link>
    </div>
  );
}
