import Link from "next/link";
import { ArrowRight } from "lucide-react";
import ProductArt from "./ProductArt";
import type { Collection } from "@/lib/types";

const ART = ["necklaces", "earrings", "bangles", "rings", "pendants", "chains"];

export default function CollectionCard({ collection, index = 0 }: { collection: Collection; index?: number }) {
  return (
    <Link href={`/collection/${collection.slug}`} className="group relative block aspect-[4/5] overflow-hidden rounded-3xl bg-maroon-dark shadow-sm">
      <div className="h-full w-full transition duration-700 group-hover:scale-105">
        {collection.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={collection.image_url} alt={collection.name} loading="lazy" decoding="async" className="h-full w-full object-cover" />
        ) : (
          <ProductArt type={ART[index % ART.length]} karat={22} id={`col-${collection.slug}`} className="h-full w-full" />
        )}
      </div>
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-5 text-ivory">
        <h3 className="font-serif text-2xl font-bold leading-tight sm:text-3xl">{collection.name}</h3>
        <span className="mt-2 inline-flex items-center gap-1.5 text-sm text-gold-light">
          Explore <ArrowRight size={15} className="transition group-hover:translate-x-1" />
        </span>
      </div>
    </Link>
  );
}
