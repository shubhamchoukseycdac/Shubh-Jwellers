import Link from "next/link";
import ProductImage from "./ProductImage";
import WishlistButton from "./WishlistButton";
import { inr, priceOf } from "@/lib/pricing";
import type { GoldRates, Product } from "@/lib/types";

export default function ProductCard({ product, gold }: { product: Product; gold: GoldRates }) {
  const price = priceOf(product, gold);
  return (
    <Link href={`/product/${product.slug}`} className="group block">
      <div className="card-glow relative aspect-square overflow-hidden rounded-2xl border border-line bg-cream">
        <div className="h-full w-full transition duration-700 group-hover:scale-105">
          <ProductImage product={product} />
        </div>
        {product.images[1] && (
          <div className="absolute inset-0 opacity-0 transition duration-500 group-hover:opacity-100">
            <ProductImage product={product} index={1} />
          </div>
        )}
        <span className="absolute left-3 top-3 rounded-full bg-maroon px-2.5 py-1 text-[11px] font-semibold tracking-wide text-gold-light">
          {product.karat}K
        </span>
        <div className="absolute right-3 top-3"><WishlistButton slug={product.slug} /></div>
        {product.in_stock && product.stock_qty != null && product.stock_qty <= 3 && (
          <span className="absolute inset-x-0 bottom-0 bg-gold/90 py-1.5 text-center text-xs font-medium text-maroon-dark">Only {product.stock_qty} left</span>
        )}
        {!product.in_stock && (
          <span className="absolute inset-x-0 bottom-0 bg-ink/70 py-1.5 text-center text-xs text-ivory">Out of stock</span>
        )}
      </div>
      <div className="mt-3 px-1">
        <h3 className="font-serif text-lg font-semibold leading-tight group-hover:text-maroon">{product.name}</h3>
        <p className="mt-0.5 text-xs text-muted">{product.weight_g} g · {product.karat}K gold</p>
        <p className="mt-1.5 text-base font-semibold tabular-nums">
          {inr(price.total)} <span className="text-[11px] font-normal text-muted">incl. GST</span>
        </p>
      </div>
    </Link>
  );
}
