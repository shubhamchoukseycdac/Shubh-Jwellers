import type { Metadata } from "next";
import { Suspense } from "react";
import AccountClient from "@/components/AccountClient";
import BrandLoader from "@/components/BrandLoader";
import { getAllProducts, getGoldRates, getTypes } from "@/lib/data";

export const metadata: Metadata = { title: "My account", robots: { index: false } };
export const revalidate = 300;

export default async function AccountPage() {
  const [products, gold, types] = await Promise.all([getAllProducts(), getGoldRates(), getTypes()]);
  return (
    <Suspense fallback={<BrandLoader />}>
      <AccountClient products={products} gold={gold} types={types} />
    </Suspense>
  );
}
