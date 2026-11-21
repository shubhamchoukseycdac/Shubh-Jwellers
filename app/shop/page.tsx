import type { Metadata } from "next";
import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import ShopFilters, { shopHref, type Query } from "@/components/ShopFilters";
import SortSelect from "@/components/SortSelect";
import { getGoldRates, getProducts, getSections, getTypes } from "@/lib/data";
import type { Karat } from "@/lib/types";

export const metadata: Metadata = { title: "Shop gold jewellery" };

type Search = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function ShopPage({ searchParams }: { searchParams: Search }) {
  const sp = await searchParams;
  const q: Query = {
    section: one(sp.section), type: one(sp.type), karat: one(sp.karat),
    q: one(sp.q), min: one(sp.min), max: one(sp.max), sort: one(sp.sort),
  };
  const [products, gold, sections, types] = await Promise.all([
    getProducts({
      section: q.section, type: q.type,
      karat: q.karat ? (Number(q.karat) as Karat) : undefined,
      q: q.q,
      min: q.min ? Number(q.min) : undefined,
      max: q.max ? Number(q.max) : undefined,
      sort: q.sort as any,
    }),
    getGoldRates(), getSections(), getTypes(),
  ]);

  const section = sections.find((s) => s.slug === q.section);
  const type = types.find((t) => t.slug === q.type);
  const heading = type?.name ?? (section ? `${section.name}'s jewellery` : q.q ? `Results for “${q.q}”` : "All jewellery");

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <div className="mb-8">
        <h1 className="font-serif text-4xl font-bold text-maroon">{heading}</h1>
        <p className="mt-1 text-sm text-muted">{products.length} pieces · prices update with today&apos;s gold rate</p>
      </div>

      <div className="grid gap-10 lg:grid-cols-[260px_1fr]">
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <ShopFilters q={q} sections={sections} types={types} />
        </aside>

        <section>
          <div className="mb-5 flex justify-end">
            <SortSelect value={q.sort ?? "featured"} base={shopHref({ ...q, sort: undefined }, {})} />
          </div>
          {products.length ? (
            <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3">
              {products.map((p) => <ProductCard key={p.slug} product={p} gold={gold} />)}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-line py-20 text-center">
              <p className="font-serif text-2xl">No pieces match these filters</p>
              <Link href="/shop" className="mt-3 inline-block text-sm text-maroon underline">Clear all filters</Link>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
