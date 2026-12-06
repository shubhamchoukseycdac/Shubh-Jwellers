import Link from "next/link";
import { ArrowRight, BadgeCheck, Gem, Scale } from "lucide-react";
import CategoryTabs from "@/components/CategoryTabs";
import CollectionCard from "@/components/CollectionCard";
import HeroCarousel from "@/components/HeroCarousel";
import ProductCard from "@/components/ProductCard";
import ProductRail from "@/components/ProductRail";
import VideoTestimonials from "@/components/VideoTestimonials";
import Recommended from "@/components/Recommended";
import Reveal from "@/components/Reveal";
import Sparkles from "@/components/Sparkles";
import TrustRibbon from "@/components/TrustRibbon";
import { getRecommendPool, getBanners, getGoldRates, getHomeSections, getSections, getTypes, getVideos } from "@/lib/data";
import type { HomeSection } from "@/lib/types";

export const revalidate = 300; // the home page is built once and served instantly; admin saves refresh it

function Heading({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="mx-auto mb-10 max-w-2xl text-center">
      <h2 className="section-title font-serif text-4xl font-bold text-maroon sm:text-5xl">{title}</h2>
      {sub && <p className="mt-4 text-muted">{sub}</p>}
    </div>
  );
}

export default async function Home() {
  const [banners, sections, types, blocks, gold, videos, pool] = await Promise.all([
    getBanners(), getSections(), getTypes(), getHomeSections(), getGoldRates(), getVideos(), getRecommendPool(),
  ]);

  const renderSection = (s: HomeSection, idx: number) => (
    <section key={s.id} className={`py-14 ${idx % 2 === 1 ? "bg-cream/60" : ""}`}>
      <div className="mx-auto max-w-7xl px-4">
        <Reveal>
          <Heading title={s.heading} sub={s.subheading} />
          {s.kind === "collections" ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {s.collections.slice(0, 6).map((c, i) => <CollectionCard key={c.id} collection={c} index={i} />)}
            </div>
          ) : s.kind === "new" ? (
            <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4">
              {s.products.map((p) => <ProductCard key={p.slug} product={p} gold={gold} />)}
            </div>
          ) : (
            <ProductRail>
              {s.products.map((p) => <ProductCard key={p.slug} product={p} gold={gold} />)}
            </ProductRail>
          )}
          <div className="mt-8 text-center">
            <Link href={s.kind === "collections" ? "/collections" : "/shop"} className="inline-flex items-center gap-2 rounded-full border border-maroon px-7 py-2.5 text-sm font-medium text-maroon transition hover:bg-maroon hover:text-ivory">
              {s.kind === "collections" ? "All collections" : "View all"} <ArrowRight size={15} />
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );

  return (
    <>
      <HeroCarousel slides={banners} />
      <TrustRibbon />

      <section className="mx-auto max-w-7xl px-4 py-16">
        <Reveal>
          <Heading title="Shop by category" sub="Find the piece you have in mind." />
          <CategoryTabs sections={sections} types={types} />
        </Reveal>
      </section>

      <Recommended products={pool} types={types} gold={gold} />

      {blocks.map(renderSection)}

      <Recommended mode="recent" products={pool} types={types} gold={gold} />

      <section className="mx-auto mt-6 max-w-7xl px-4">
        <Reveal>
          <Link href="/exchange" className="group relative block overflow-hidden rounded-3xl bg-gradient-to-br from-maroon-dark via-maroon to-[#8c2145] p-8 text-ivory sm:p-12">
            <div className="absolute -right-16 -top-16 h-72 w-72 rounded-full bg-gold-light/15 blur-3xl" />
            <Sparkles />
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-gold-light">Gold exchange</p>
            <h2 className="mt-3 max-w-xl font-serif text-4xl font-bold leading-tight sm:text-5xl">Old gold in. Something new out.</h2>
            <p className="mt-3 max-w-lg text-ivory/80">Weighed and tested in front of you, valued at today&apos;s rate. Find a store near you.</p>
            <span className="gold-btn sheen mt-6 inline-flex items-center gap-2 rounded-full px-7 py-3 text-sm font-semibold text-maroon-dark">
              Explore exchange <ArrowRight size={16} className="transition group-hover:translate-x-1" />
            </span>
          </Link>
        </Reveal>
      </section>

      <section className="mx-auto mt-16 grid max-w-7xl gap-6 px-4 md:grid-cols-3">
        {[
          [Scale, "Priced at today's rate", "Prices move with the daily gold rate, so you always pay a fair, current price."],
          [BadgeCheck, "Purity you can see", "24K, 22K, 20K and 18K, with the karat shown on every piece."],
          [Gem, "Honest breakup", "Gold value, making charges and GST, itemised on every product page."],
        ].map(([Icon, t, d]: any, i) => (
          <Reveal key={t} delay={i * 100}>
            <div className="h-full rounded-3xl bg-cream p-7">
              <Icon className="text-gold" size={28} />
              <h3 className="mt-3 font-serif text-2xl font-semibold">{t}</h3>
              <p className="mt-1 text-sm text-muted">{d}</p>
            </div>
          </Reveal>
        ))}
      </section>

      {videos.length > 0 && (
        <section className="mt-16 bg-cream/60 py-14">
          <div className="mx-auto max-w-7xl px-4">
            <Reveal>
              <Heading title="Sona kitna Sona he" sub="Real words from families who chose Shubh." />
              <VideoTestimonials videos={videos} />
            </Reveal>
          </div>
        </section>
      )}
    </>
  );
}
