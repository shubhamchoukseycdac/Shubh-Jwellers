"use client";
import { useEffect } from "react";
import { reconcile, useWishlist } from "@/lib/wishlist";

/** Keeps the heart count honest: only pieces that still exist in the shop are counted. */
export default function WishlistReconcile({ slugs }: { slugs: string[] }) {
  const w = useWishlist();
  useEffect(() => { reconcile(slugs); }, [w.ready, w.slugs, w.collections, slugs]);
  return null;
}
