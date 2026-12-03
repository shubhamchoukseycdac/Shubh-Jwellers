import type { Metadata } from "next";
import CollectionCard from "@/components/CollectionCard";
import Breadcrumbs from "@/components/Breadcrumbs";
import Reveal from "@/components/Reveal";
import { getCollections } from "@/lib/data";

export const metadata: Metadata = { title: "Collections" };
export const revalidate = 300;

export default async function CollectionsPage() {
  const collections = await getCollections();
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:py-12">
      <Breadcrumbs items={[{ label: "Collections" }]} />
      <h1 className="section-title text-center font-serif text-5xl font-bold text-maroon">Shubh Collections</h1>
      <p className="mx-auto mt-4 max-w-xl text-center text-muted">Pieces gathered by occasion and mood. Pick a collection to explore.</p>
      <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {collections.map((c, i) => <Reveal key={c.id} delay={(i % 3) * 80}><CollectionCard collection={c} index={i} /></Reveal>)}
      </div>
      {!collections.length && <p className="mt-10 text-center text-muted">Collections are coming soon.</p>}
    </div>
  );
}
