import type { Metadata } from "next";
import { Suspense } from "react";
import ShopClient from "@/components/ShopClient";
import { getAllProducts, getGoldRates, getSections, getTypes } from "@/lib/data";

export const metadata: Metadata = { title: "Shop gold jewellery" };
export const revalidate = 300;

// The page itself is pre-built and cached. Filtering and sorting happen in the browser, so every click is instant.
export default async function ShopPage() {
  const [products, gold, sections, types] = await Promise.all([getAllProducts(), getGoldRates(), getSections(), getTypes()]);
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-10"><div className="skeleton h-10 w-72 rounded-lg" /></div>}>
      <ShopClient products={products} gold={gold} sections={sections} types={types} />
    </Suspense>
  );
}
