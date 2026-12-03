import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ProductCard from "@/components/ProductCard";
import ProductArt from "@/components/ProductArt";
import Breadcrumbs from "@/components/Breadcrumbs";
import Reveal from "@/components/Reveal";
import { getCollection, getCollections, getGoldRates } from "@/lib/data";
import CollectionCard from "@/components/CollectionCard";

type Props = { params: Promise<{ slug: string }> };
export const revalidate = 300;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await getCollection((await params).slug);
  return c ? { title: c.collection.name, description: c.collection.description } : {};
}

export default async function CollectionPage({ params }: Props) {
  const { slug } = await params;
  const [data, gold, all] = await Promise.all([getCollection(slug), getGoldRates(), getCollections()]);
  if (!data) notFound();
  const { collection, products } = data;
  const others = all.filter((c) => c.slug !== slug).slice(0, 3);

  return (
    <>
      <div className="mx-auto max-w-7xl px-4 pt-4">
        <Breadcrumbs className="!mb-2" items={[{ label: "Collections", href: "/collections" }, { label: collection.name }]} />
      </div>
      <section className="relative isolate overflow-hidden bg-gradient-to-br from-maroon-dark via-maroon to-[#8c2145] text-ivory">
        {collection.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={collection.image_url} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-60" />
        ) : (
          <div className="absolute inset-y-0 right-0 -z-10 hidden w-1/3 items-center justify-center p-8 md:flex">
            <div className="floaty aspect-square w-full max-w-xs overflow-hidden rounded-[2rem] border border-gold-light/30 shadow-2xl">
              <ProductArt type={products[0]?.type_slug ?? "necklaces"} karat={22} id={`colhero-${slug}`} className="h-full w-full" />
            </div>
          </div>
        )}
        {collection.image_url && <div className="absolute inset-0 -z-10 bg-gradient-to-r from-black/60 to-transparent" />}
        <div className="mx-auto max-w-7xl px-4 py-16 md:py-24">
          <nav className="text-xs text-ivory/70" aria-label="Breadcrumb">
            <Link href="/" className="hover:text-gold-light">Home</Link> / <Link href="/collections" className="hover:text-gold-light">Collections</Link>
          </nav>
          <h1 className="mt-4 max-w-2xl font-serif text-5xl font-bold leading-[1.02] sm:text-7xl">{collection.name}</h1>
          {collection.description && <p className="mt-4 max-w-xl text-ivory/85 md:text-lg">{collection.description}</p>}
          <p className="mt-6 text-sm text-gold-light">{products.length} {products.length === 1 ? "piece" : "pieces"}</p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-14">
        {products.length ? (
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
            {products.map((p, i) => (
              <Reveal key={p.slug} delay={(i % 4) * 70}><ProductCard product={p} gold={gold} /></Reveal>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-line py-20 text-center">
            <p className="font-serif text-2xl">New pieces are coming to this collection</p>
            <Link href="/shop" className="mt-3 inline-block text-sm text-maroon underline">Browse all jewellery</Link>
          </div>
        )}

        {others.length > 0 && (
          <section className="mt-20">
            <h2 className="mb-6 font-serif text-3xl font-bold text-maroon">More collections</h2>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {others.map((c, i) => <CollectionCard key={c.id} collection={c} index={i + 1} />)}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
