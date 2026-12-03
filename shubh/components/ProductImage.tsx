import Image from "next/image";
import ProductArt from "./ProductArt";
import type { Product } from "@/lib/types";

/** Real photo when the admin has uploaded one, illustrated placeholder otherwise. */
export default function ProductImage({
  product,
  index = 0,
  sizes = "(min-width:1024px) 25vw, 50vw",
  priority = false,
}: {
  product: Product;
  index?: number;
  sizes?: string;
  priority?: boolean;
}) {
  const src = product.images[index];
  if (!src)
    return <ProductArt type={product.type_slug} karat={product.karat} id={`${product.slug}-${index}`} className="h-full w-full" />;
  return <Image src={src} alt={product.name} fill sizes={sizes} priority={priority} unoptimized className="object-cover" />;
}
