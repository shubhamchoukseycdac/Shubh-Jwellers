"use client";
import { useEffect, useMemo, useState } from "react";
import ProductCard from "./ProductCard";
import ProductRail from "./ProductRail";
import { useCart } from "./cart";
import { loadProfile } from "@/lib/profile";
import { recommend } from "@/lib/reco";
import { onUserChange } from "@/lib/session";
import { activitySnapshot, parseActivity, subscribeActivity } from "@/lib/track";
import { useWishlist } from "@/lib/wishlist";
import type { GoldRates, JewelryType, Product } from "@/lib/types";
import { useSyncExternalStore } from "react";

/**
 * "Recommended for you" / "Recently viewed". Built on this device from what the customer looked at, searched,
 * saved and carted, plus the interests on their profile. Shows nothing until there is something to go on.
 */
export default function Recommended({
  products, types, gold, mode = "recommended", exclude, title, subtitle,
}: {
  products: Product[]; types: JewelryType[]; gold: GoldRates; mode?: "recommended" | "recent";
  exclude?: string; title?: string; subtitle?: string;
}) {
  const raw = useSyncExternalStore(subscribeActivity, activitySnapshot, () => "");
  const { slugs: liked } = useWishlist();
  const cart = useCart();
  const [interests, setInterests] = useState<string[]>([]);

  useEffect(() => onUserChange((u) => {
    if (!u) { setInterests([]); return; }
    loadProfile(u).then((p) => setInterests(p.interests)).catch(() => undefined);
  }), []);

  const list = useMemo(() => {
    const a = parseActivity(raw);
    if (mode === "recent") {
      const by = new Map(products.map((p) => [p.slug, p]));
      return a.views.map((v) => by.get(v.slug)).filter((p): p is Product => Boolean(p) && p!.slug !== exclude).slice(0, 8);
    }
    return recommend(products, types, {
      viewed: a.views, searches: a.searches.map((s) => s.q), liked, carted: cart.slugs, interests,
    }, 9).filter((p) => p.slug !== exclude).slice(0, 8);
  }, [raw, products, types, liked, cart.slugs, interests, mode, exclude]);

  if (list.length < (mode === "recent" ? 2 : 3)) return null;
  return (
    <section className="mx-auto max-w-7xl px-4 py-10 md:py-14">
      <div className="mb-6 text-center">
        <h2 className="section-title font-serif text-3xl font-bold text-maroon md:text-4xl">{title ?? (mode === "recent" ? "Recently viewed" : "Recommended for you")}</h2>
        <p className="mt-3 text-sm text-muted">{subtitle ?? (mode === "recent" ? "Pick up where you left off." : "Based on what you have looked at and saved.")}</p>
      </div>
      <ProductRail>
        {list.map((p) => <ProductCard key={p.slug} product={p} gold={gold} />)}
      </ProductRail>
    </section>
  );
}
