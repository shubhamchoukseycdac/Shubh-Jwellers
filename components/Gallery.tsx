"use client";
import { useState } from "react";
import ProductArt from "./ProductArt";
import Image from "next/image";
import type { Product } from "@/lib/types";

/** Main image + thumbnails. Without photos, shows the illustration with a zoomable detail view. */
export default function Gallery({ product }: { product: Product }) {
  const [i, setI] = useState(0);
  const [zoom, setZoom] = useState(false);
  const photos = product.images;
  const views = photos.length ? photos : ["art", "detail"];

  return (
    <div>
      <div
        className="relative aspect-square cursor-zoom-in overflow-hidden rounded-3xl border border-line bg-cream"
        onClick={() => setZoom((z) => !z)}
      >
        <div className={`h-full w-full transition duration-500 ${zoom ? "scale-[1.8]" : ""} ${!photos.length && i === 1 ? "scale-[1.5]" : ""}`}>
          {photos.length ? (
            <Image src={photos[i]} alt={product.name} fill priority unoptimized sizes="(min-width:1024px) 50vw, 100vw" className="object-cover" />
          ) : (
            <ProductArt type={product.type_slug} karat={product.karat} id={`g-${product.slug}`} className="h-full w-full" />
          )}
        </div>
        <span className="absolute bottom-3 left-3 rounded-full bg-white/80 px-3 py-1 text-[11px] text-muted">
          {zoom ? "Tap to zoom out" : "Tap to zoom"}
        </span>
      </div>
      <div className="mt-3 flex gap-3">
        {views.map((v, idx) => (
          <button
            key={idx}
            onClick={() => { setI(idx); setZoom(false); }}
            aria-label={`View ${idx + 1}`}
            className={`relative h-20 w-20 overflow-hidden rounded-xl border-2 ${i === idx ? "border-gold" : "border-line"}`}
          >
            {photos.length ? (
              <Image src={photos[idx]} alt="" fill unoptimized sizes="80px" className="object-cover" />
            ) : (
              <div className={idx === 1 ? "h-full w-full scale-150" : "h-full w-full"}>
                <ProductArt type={product.type_slug} karat={product.karat} id={`t-${product.slug}-${idx}`} className="h-full w-full" />
              </div>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
