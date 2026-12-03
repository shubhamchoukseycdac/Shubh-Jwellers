"use client";
import { Heart } from "lucide-react";
import { like, openSheet, useWishlist } from "@/lib/wishlist";

/** Tapping the heart saves the piece and opens a small sheet to file it into a collection. */
export default function WishlistButton({ slug, label = false }: { slug: string; label?: boolean }) {
  const { slugs } = useWishlist();
  const saved = slugs.includes(slug);
  const click = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!saved) void like(slug);
    openSheet(slug);
  };
  return (
    <button
      onClick={click}
      aria-pressed={saved}
      aria-label={saved ? "Saved. Manage wishlist" : "Add to wishlist"}
      className={
        label
          ? "inline-flex items-center gap-2 rounded-full border border-line px-5 py-3 text-sm font-medium transition hover:border-maroon"
          : "grid h-10 w-10 place-items-center rounded-full bg-white/90 shadow transition hover:scale-110 active:scale-90"
      }
    >
      <Heart size={18} className={saved ? "fill-maroon text-maroon" : "text-ink"} />
      {label && (saved ? "Saved to wishlist" : "Add to wishlist")}
    </button>
  );
}
