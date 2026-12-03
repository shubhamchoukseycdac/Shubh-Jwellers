"use client";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { useCart } from "./cart";

export default function AddToCartButton({ slug, inStock }: { slug: string; inStock: boolean }) {
  const cart = useCart();
  if (!inStock)
    return <button disabled className="rounded-full bg-line px-7 py-3 text-sm font-semibold text-muted">Out of stock</button>;
  if (cart.has(slug))
    return (
      <Link href="/cart" className="inline-flex items-center gap-2 rounded-full bg-maroon px-7 py-3 text-sm font-semibold text-ivory shadow">
        <ShoppingBag size={18} /> In your cart · View cart
      </Link>
    );
  return (
    <button onClick={() => cart.add(slug)} className="gold-btn inline-flex items-center gap-2 rounded-full px-7 py-3 text-sm font-semibold text-maroon-dark shadow">
      <ShoppingBag size={18} /> Add to cart
    </button>
  );
}
