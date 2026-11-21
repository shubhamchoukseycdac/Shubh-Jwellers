import Link from "next/link";
import { ArrowRight, BadgeCheck, Gem, Scale } from "lucide-react";
import ProductArt from "@/components/ProductArt";
import ProductCard from "@/components/ProductCard";
import { getGoldRates, getProducts, getSections, getTypes } from "@/lib/data";

export default async function Home() {
  const [gold, sections, types, featured] = await Promise.all([
    getGoldRates(), getSections(), getTypes(), getProducts({ sort: "featured" }),
  ]);
  const picks = featured.filter((p) => p.featured).slice(0, 8);

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-maroon-dark via-maroon to-[#8c2145] text-ivory">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-16 md:grid-cols-2 md:py-24">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-gold-light">Hallmarked · Transparent · Timeless</p>
            <h1 className="mt-4 font-serif text-5xl font-bold leading-[1.05] sm:text-6xl">
              Gold you can <span className="gold-text">trust</span>, priced in the open.
            </h1>
            <p className="mt-5 max-w-md text-ivory/80">
              Every piece shows its weight, purity and making charge, priced at today&apos;s gold rate. Nothing hidden.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/shop" className="gold-btn inline-flex items-center gap-2 rounded-full px-7 py-3 text-sm font-semibold text-maroon-dark">
                Shop the collection <ArrowRight size={16} />
              </Link>
              {sections.map((s) => (
                <Link key={s.slug} href={`/shop?section=${s.slug}`} className="rounded-full border border-gold-light/50 px-6 py-3 text-sm hover:bg-white/10">
                  {s.name}
                </Link>
              ))}
            </div>
          </div>
          <div className="mx-auto grid w-full max-w-md grid-cols-2 gap-4">
            <div className="overflow-hidden rounded-3xl border border-gold-light/30 shadow-2xl"><ProductArt type="necklaces" karat={22} id="h1" className="h-full w-full" /></div>
            <div className="mt-10 overflow-hidden rounded-3xl border border-gold-light/30 shadow-2xl"><ProductArt type="rings" karat={18} id="h2" className="h-full w-full" /></div>
          </div>
        </div>
      </section>

      {/* Shop by section & type */}
      <section className="mx-auto max-w-7xl px-4 pt-20">
        <h2 className="font-serif text-4xl font-bold text-maroon">Shop by category</h2>
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {sections.map((s) => (
            <div key={s.slug} className="rounded-3xl border border-line bg-white p-6">
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-3xl font-semibold">{s.name}</h3>
                <Link href={`/shop?section=${s.slug}`} className="text-sm text-maroon underline">View all</Link>
              </div>
              <div className="mt-5 grid grid-cols-4 gap-3">
                {types.filter((t) => t.section_slug === s.slug).map((t) => (
                  <Link key={t.slug} href={`/shop?section=${s.slug}&type=${t.slug}`} className="group text-center">
                    <div className="overflow-hidden rounded-2xl border border-line transition group-hover:border-gold">
                      <ProductArt type={t.slug} karat={22} id={`c-${t.slug}`} className="h-full w-full transition duration-500 group-hover:scale-110" />
                    </div>
                    <p className="mt-2 text-sm font-medium">{t.name}</p>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Featured */}
      <section className="mx-auto max-w-7xl px-4 pt-20">
        <div className="flex items-end justify-between">
          <h2 className="font-serif text-4xl font-bold text-maroon">Featured pieces</h2>
          <Link href="/shop" className="text-sm text-maroon underline">See everything</Link>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4">
          {picks.map((p) => <ProductCard key={p.slug} product={p} gold={gold} />)}
        </div>
      </section>

      {/* Promise */}
      <section className="mx-auto mt-20 grid max-w-7xl gap-6 px-4 md:grid-cols-3">
        {[
          [Scale, "Priced at today's rate", "Prices move with the daily gold rate, so you always pay a fair, current price."],
          [BadgeCheck, "Hallmarked purity", "24K, 22K, 20K and 18K, with purity clearly shown on every piece."],
          [Gem, "Honest breakup", "Gold value, making charges and GST, itemised on every product page."],
        ].map(([Icon, t, d]: any) => (
          <div key={t} className="rounded-3xl bg-cream p-7">
            <Icon className="text-gold" size={28} />
            <h3 className="mt-3 font-serif text-2xl font-semibold">{t}</h3>
            <p className="mt-1 text-sm text-muted">{d}</p>
          </div>
        ))}
      </section>
    </>
  );
}
