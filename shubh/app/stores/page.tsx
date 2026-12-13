import type { Metadata } from "next";
import Link from "next/link";
import Breadcrumbs from "@/components/Breadcrumbs";
import StoreFinder from "@/components/StoreFinder";
import { getStores } from "@/lib/data";

export const metadata: Metadata = {
  title: "Our stores",
  description: "Find a Shubh store near you. Directions, phone and WhatsApp for every store.",
};
export const revalidate = 300;

// A light page of its own, so the Store button opens instantly (the Gold Exchange page is much bigger).
export default async function StoresPage() {
  const stores = await getStores();
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 md:py-12">
      <Breadcrumbs items={[{ label: "Our stores" }]} />
      <div className="mt-4 text-center">
        <h1 className="section-title font-serif text-4xl font-bold text-maroon md:text-5xl">Our stores</h1>
        <p className="mx-auto mt-4 max-w-xl text-muted">See the pieces in person, check the purity, and get help from our team.</p>
      </div>
      <div className="mt-8">
        {stores.length ? <StoreFinder stores={stores} /> : <p className="py-12 text-center text-muted">Store details will appear here soon.</p>}
      </div>
      <p className="mt-10 text-center text-sm text-muted">
        Want to swap old gold for new jewellery? <Link href="/exchange" className="font-medium text-maroon underline underline-offset-2">See how gold exchange works</Link>
      </p>
    </div>
  );
}
