import ProductArt from "./ProductArt";

/** The admin's photo for a jewellery type, or an illustrated placeholder until one is uploaded. */
export default function TypeThumb({ type, className = "" }: { type: { slug: string; name: string; image_url?: string | null }; className?: string }) {
  if (type.image_url)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={type.image_url} alt={type.name} loading="lazy" decoding="async" className={`h-full w-full object-cover ${className}`} />;
  return <ProductArt type={type.slug} karat={22} id={`t-${type.slug}`} className={`h-full w-full ${className}`} />;
}
