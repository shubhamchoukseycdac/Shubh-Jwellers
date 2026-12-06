import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BadgeCheck, MessageCircle, ShieldCheck } from "lucide-react";
import BisCareLink from "@/components/BisCareLink";
import Breadcrumbs from "@/components/Breadcrumbs";
import Gallery from "@/components/Gallery";
import ProductViewTracker from "@/components/ProductViewTracker";
import Recommended from "@/components/Recommended";
import ReturnPolicy from "@/components/ReturnPolicy";
import PincodeCheck from "@/components/PincodeCheck";
import PriceBreakup from "@/components/PriceBreakup";
import ProductCard from "@/components/ProductCard";
import WishlistButton from "@/components/WishlistButton";
import AddToCartButton from "@/components/AddToCartButton";
import { getRecommendPool, getGoldRates, getProduct, getProductSlugs, getRelated, getSections, getTypes } from "@/lib/data";
import { inr, priceOf } from "@/lib/pricing";

export const revalidate = 300;
export async function generateStaticParams() {
  try { return (await getProductSlugs()).map((slug) => ({ slug })); } catch { return []; }
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProduct((await params).slug);
  return p ? { title: p.name, description: p.description } : {};
}

const PURITY: Record<number, string> = { 24: "99.9%", 22: "91.6%", 20: "83.3%", 18: "75.0%" };

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();

  const [gold, related, sections, types, all] = await Promise.all([
    getGoldRates(), getRelated(product), getSections(), getTypes(), getRecommendPool(),
  ]);
  const price = priceOf(product, gold);
  const section = sections.find((s) => s.slug === product.section_slug);
  const type = types.find((t) => t.slug === product.type_slug);
  const wa = process.env.NEXT_PUBLIC_WHATSAPP; // e.g. 919876543210
  const waText = encodeURIComponent(`Hi, I'm interested in "${product.name}" (${product.karat}K, ${product.weight_g} g).`);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <Breadcrumbs items={[
        { label: "Shop", href: "/shop" },
        { label: section?.name ?? "Section", href: `/shop?section=${product.section_slug}` },
        { label: type?.name ?? "Type", href: `/shop?section=${product.section_slug}&type=${product.type_slug}` },
        { label: product.name },
      ]} />
      <ProductViewTracker slug={product.slug} type={product.type_slug} />

      <div className="grid gap-10 lg:grid-cols-2">
        <Gallery product={product} />

        <div className="space-y-6">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-maroon px-3 py-1 text-xs font-semibold text-gold-light">
              <BadgeCheck size={14} /> {product.karat}K · {PURITY[product.karat]} pure
            </span>
            <h1 className="mt-3 font-serif text-4xl font-bold leading-tight text-maroon sm:text-5xl">{product.name}</h1>
            <p className="mt-3 max-w-prose text-muted">{product.description}</p>
          </div>

          <div>
            <p className="font-serif text-4xl font-bold tabular-nums">{inr(price.total)}</p>
            <p className="text-xs text-muted">Inclusive of making charges{price.extrasTotal > 0 ? ", diamond / other charges" : ""} and 3% GST · at today&apos;s rate</p>
          </div>

          {product.in_stock && product.stock_qty != null && product.stock_qty <= 3 && (
            <p className="text-sm font-semibold text-red-700">Only {product.stock_qty} left in stock</p>
          )}

          <div className="flex flex-wrap gap-3">
            <AddToCartButton slug={product.slug} inStock={product.in_stock} />
            {wa && (
              <a
                href={`https://wa.me/${wa}?text=${waText}`} target="_blank" rel="noopener"
                className="inline-flex items-center gap-2 rounded-full border border-line px-6 py-3 text-sm font-medium hover:border-maroon"
              >
                <MessageCircle size={18} /> Enquire on WhatsApp
              </a>
            )}
            <WishlistButton slug={product.slug} label />
          </div>

          <PriceBreakup product={product} price={price} rate={gold.rates[product.karat]} />

          <dl className="grid grid-cols-3 gap-3 text-center text-sm">
            {[["Weight", `${product.weight_g} g`], ["Purity", `${product.karat}K`], ["Making", `${product.making_charge_pct}%`]].map(([k, v]) => (
              <div key={k} className="rounded-xl border border-line bg-white py-3">
                <dt className="text-xs text-muted">{k}</dt>
                <dd className="font-semibold">{v}</dd>
              </div>
            ))}
          </dl>

          <PincodeCheck />

          <div className="grid gap-3 sm:grid-cols-2">
            <ReturnPolicy />
            <div className="flex items-center gap-3 rounded-2xl border border-line bg-white p-3.5 text-sm">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-cream text-maroon"><ShieldCheck size={22} /></span>
              <span><span className="block font-semibold text-maroon">BIS hallmarked</span><span className="text-xs text-muted">Purity you can verify</span></span>
            </div>
          </div>
          <BisCareLink />
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-20">
          <h2 className="mb-6 font-serif text-3xl font-bold text-maroon">You may also like</h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {related.map((r) => <ProductCard key={r.slug} product={r} gold={gold} />)}
          </div>
        </section>
      )}
      <Recommended products={all} types={types} gold={gold} exclude={product.slug} title="Picked for you" />
      <Recommended mode="recent" products={all} types={types} gold={gold} exclude={product.slug} />
    </div>
  );
}
