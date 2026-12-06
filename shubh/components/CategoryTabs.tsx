"use client";
import Link from "next/link";
import { useState } from "react";
import TypeThumb from "./TypeThumb";
import type { JewelryType, Section } from "@/lib/types";

/** "Shop by category": a Women / Men switch, then big photo tiles for each type. */
export default function CategoryTabs({ sections, types }: { sections: Section[]; types: JewelryType[] }) {
  const withTypes = sections.filter((s) => types.some((t) => t.section_slug === s.slug));
  const [active, setActive] = useState(withTypes[0]?.slug ?? "");
  const list = types.filter((t) => t.section_slug === active);
  if (!withTypes.length) return null;

  return (
    <div>
      <div className="mb-8 flex justify-center gap-2" role="tablist" aria-label="Shop by section">
        {withTypes.map((s) => (
          <button key={s.slug} role="tab" aria-selected={active === s.slug} onClick={() => setActive(s.slug)}
            className={`rounded-full px-6 py-2.5 text-sm font-medium transition ${active === s.slug ? "bg-maroon text-ivory shadow" : "border border-line bg-white hover:border-gold"}`}>
            {s.name}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4">
        {list.map((t, i) => (
          <Link key={`${active}-${t.slug}`} href={`/shop?section=${t.section_slug}&type=${t.slug}`} className="tile-in group text-center" style={{ animationDelay: `${i * 70}ms` }}>
            <div className="card-glow aspect-[4/5] overflow-hidden rounded-2xl border border-line bg-cream shadow-sm transition duration-500 group-hover:-translate-y-1">
              <TypeThumb type={t} className="transition duration-700 group-hover:scale-105" />
            </div>
            <p className="mt-3 font-serif text-xl font-semibold uppercase tracking-wide group-hover:text-maroon">{t.name}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
