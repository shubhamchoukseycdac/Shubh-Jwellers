import type { Metadata } from "next";
import { Suspense } from "react";
import AccountClient from "@/components/AccountClient";
import BrandLoader from "@/components/BrandLoader";
import { getTypes } from "@/lib/data";

export const metadata: Metadata = { title: "My account", robots: { index: false } };
export const revalidate = 300;

// Only the small list of jewellery types is sent to the browser; saved pieces are fetched on demand.
export default async function AccountPage() {
  const types = await getTypes();
  return (
    <Suspense fallback={<BrandLoader />}>
      <AccountClient types={types} />
    </Suspense>
  );
}
