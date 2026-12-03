"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { SlidersHorizontal, X } from "lucide-react";
import Breadcrumbs from "./Breadcrumbs";
import ProductCard from "./ProductCard";
import { priceOf } from "@/lib/pricing";
import { rememberSearch, track } from "@/lib/track";
import { KARATS, type GoldRates, type JewelryType, type Product, type Section } from "@/lib/types";

interface Q { section?: string; type?: string; karat?: string; q?: string; min?: string; max?: string; sort?: string }

const BANDS: { label: string; min?: string; max?: string }[] = [
  { label: "Any price" },
  { label: "Under ₹50k", max: "50000" },
  { label: "₹50k – ₹1.5L", min: "50000", max: "150000" },
  { label: "₹1.5L – ₹3L", min: "150000", max: "300000" },
  { label: "Above ₹3L", min: "300000" },
];

const chip = (on: boolean) =>
  `rounded-full border px-3.5 py-1.5 text-sm transition active:scale-95 ${on ? "border-maroon bg-maroon text-ivory" : "border-line bg-white hover:border-gold"}`;

export default function ShopClient({
  products, gold, sections, types,
}: { products: Product[]; gold: GoldRates; sections: Section[]; types: JewelryType[] }) {
  const sp = useSearchParams();
  const [q, setQ] = useState<Q>(() => Object.fromEntries(sp.entries()) as Q);
  const [open, setOpen] = useState(false);

  // A link from the menu or a banner (e.g. /shop?type=earrings) changes the address: follow it.
  const spKey = sp.toString();
  useEffect(() => {
    setQ((cur) => {
      const mine = new URLSearchParams(Object.entries(cur).filter(([, v]) => v) as [string, string][]).toString();
      return mine === spKey ? cur : (Object.fromEntries(new URLSearchParams(spKey).entries()) as Q);
    });
  }, [spKey]);

  // Update the screen first, then the address bar. No server round trip.
  const set = useCallback((change: Partial<Q>) => {
    setQ((cur) => {
      const next = { ...cur, ...change };
      const usp = new URLSearchParams();
      for (const [k, v] of Object.entries(next)) if (v) usp.set(k, v);
      const qs = usp.toString();
      window.history.replaceState(null, "", qs ? `/shop?${qs}` : "/shop");
      return next;
    });
  }, []);

  // remember what the customer searched for (after they stop typing / on arrival from the header search)
  useEffect(() => {
    const term = q.q?.trim();
    if (!term || term.length < 2) return;
    const t = setTimeout(() => { rememberSearch(term); track("search", { query: term }); }, 900);
    return () => clearTimeout(t);
  }, [q.q]);

  const list = useMemo(() => {
    const term = q.q?.trim().toLowerCase();
    const min = q.min ? Number(q.min) : undefined;
    const max = q.max ? Number(q.max) : undefined;
    const total = new Map(products.map((p) => [p.slug, priceOf(p, gold).total]));
    let r = products.filter((p) =>
      (!q.section || p.section_slug === q.section) && (!q.type || p.type_slug === q.type) &&
      (!q.karat || p.karat === Number(q.karat)) &&
      (!term || p.name.toLowerCase().includes(term) || p.description.toLowerCase().includes(term)) &&
      (min == null || total.get(p.slug)! >= min) && (max == null || total.get(p.slug)! <= max));
    switch (q.sort) {
      case "price-asc": r = [...r].sort((a, b) => total.get(a.slug)! - total.get(b.slug)!); break;
      case "price-desc": r = [...r].sort((a, b) => total.get(b.slug)! - total.get(a.slug)!); break;
      case "weight-desc": r = [...r].sort((a, b) => b.weight_g - a.weight_g); break;
      case "newest": r = [...r].sort((a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? "")); break;
      default: r = [...r].sort((a, b) => Number(b.featured) - Number(a.featured));
    }
    return r;
  }, [products, gold, q]);

  const section = sections.find((s) => s.slug === q.section);
  const type = types.find((t) => t.slug === q.type);
  const heading = type?.name ?? (section ? `${section.name}'s jewellery` : q.q ? `Results for “${q.q}”` : "All jewellery");
  const shownTypes = q.section ? types.filter((t) => t.section_slug === q.section) : [];
  const active = [q.section, q.type, q.karat, q.min || q.max, q.q].filter(Boolean).length;

  const filters = (
    <div className="space-y-6">
      <Group title="Section">
        <button className={chip(!q.section)} onClick={() => set({ section: undefined, type: undefined })}>All</button>
        {sections.map((s) => <button key={s.slug} className={chip(q.section === s.slug)} onClick={() => set({ section: s.slug, type: undefined })}>{s.name}</button>)}
      </Group>
      {shownTypes.length > 0 && (
        <Group title="Type">
          <button className={chip(!q.type)} onClick={() => set({ type: undefined })}>All</button>
          {shownTypes.map((t) => <button key={t.slug} className={chip(q.type === t.slug)} onClick={() => set({ type: t.slug })}>{t.name}</button>)}
        </Group>
      )}
      <Group title="Purity">
        <button className={chip(!q.karat)} onClick={() => set({ karat: undefined })}>Any</button>
        {KARATS.map((k) => <button key={k} className={chip(q.karat === String(k))} onClick={() => set({ karat: String(k) })}>{k}K</button>)}
      </Group>
      <Group title="Price">
        {BANDS.map((b) => (
          <button key={b.label} className={chip((q.min ?? "") === (b.min ?? "") && (q.max ?? "") === (b.max ?? ""))} onClick={() => set({ min: b.min, max: b.max })}>{b.label}</button>
        ))}
      </Group>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:py-10">
      <Breadcrumbs items={[
        { label: "Shop", href: section || type || q.q ? "/shop" : undefined },
        ...(section ? [{ label: section.name, href: type ? `/shop?section=${section.slug}` : undefined }] : []),
        ...(type ? [{ label: type.name }] : []),
      ]} />
      <div className="mb-6 md:mb-8">
        <h1 className="font-serif text-3xl font-bold text-maroon md:text-4xl">{heading}</h1>
        <p className="mt-1 text-sm text-muted">{list.length} pieces · prices update with today&apos;s gold rate</p>
      </div>

      <div className="grid gap-10 lg:grid-cols-[260px_1fr]">
        <aside className="hidden lg:sticky lg:top-28 lg:block lg:self-start">{filters}</aside>

        <section>
          <div className="mb-5 flex items-center justify-between gap-3">
            <button className="btn-ghost inline-flex items-center gap-2 lg:hidden" onClick={() => setOpen(true)}>
              <SlidersHorizontal size={16} /> Filters{active ? ` (${active})` : ""}
            </button>
            <label className="ml-auto flex items-center gap-2 text-sm">
              <span className="text-muted">Sort</span>
              <select value={q.sort ?? "featured"} onChange={(e) => set({ sort: e.target.value === "featured" ? undefined : e.target.value })}
                className="rounded-lg border border-line bg-white px-3 py-2 outline-none focus:border-gold">
                <option value="featured">Featured</option>
                <option value="newest">Newest</option>
                <option value="price-asc">Price: low to high</option>
                <option value="price-desc">Price: high to low</option>
                <option value="weight-desc">Heaviest first</option>
              </select>
            </label>
          </div>
          {list.length ? (
            <div className="grid grid-cols-2 gap-x-3 gap-y-7 md:grid-cols-3 md:gap-x-4 md:gap-y-8">
              {list.map((p) => <ProductCard key={p.slug} product={p} gold={gold} />)}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-line py-20 text-center">
              <p className="font-serif text-2xl">No pieces match these filters</p>
              <button onClick={() => setQ({}) } className="mt-3 text-sm text-maroon underline">Clear all filters</button>
            </div>
          )}
        </section>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Filters">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-3xl bg-ivory p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-serif text-2xl font-semibold">Filters</h2>
              <button aria-label="Close" onClick={() => setOpen(false)}><X /></button>
            </div>
            {filters}
            <button className="btn mt-6 w-full" onClick={() => setOpen(false)}>Show {list.length} pieces</button>
          </div>
        </div>
      )}
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 text-sm font-semibold text-muted">{title}</h3>
      <div className="flex flex-wrap gap-2">{children}</div>
    </section>
  );
}
