import Link from "next/link";
import { KARATS, type JewelryType, type Section } from "@/lib/types";

export interface Query {
  section?: string; type?: string; karat?: string; q?: string;
  min?: string; max?: string; sort?: string;
}

const href = (cur: Query, change: Partial<Query>) => {
  const merged = { ...cur, ...change };
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(merged)) if (v) sp.set(k, v);
  const s = sp.toString();
  return s ? `/shop?${s}` : "/shop";
};

const PRICE_BANDS: { label: string; min?: string; max?: string }[] = [
  { label: "Any price" },
  { label: "Under ₹50k", max: "50000" },
  { label: "₹50k – ₹1.5L", min: "50000", max: "150000" },
  { label: "₹1.5L – ₹3L", min: "150000", max: "300000" },
  { label: "Above ₹3L", min: "300000" },
];

const chip = (on: boolean) =>
  `rounded-full border px-3.5 py-1.5 text-sm transition ${
    on ? "border-maroon bg-maroon text-ivory" : "border-line bg-white hover:border-gold"
  }`;

export default function ShopFilters({
  q, sections, types,
}: { q: Query; sections: Section[]; types: JewelryType[] }) {
  const shownTypes = q.section ? types.filter((t) => t.section_slug === q.section) : [];
  return (
    <div className="space-y-6">
      <Group title="Section">
        <Link href={href(q, { section: undefined, type: undefined })} className={chip(!q.section)}>All</Link>
        {sections.map((s) => (
          <Link key={s.slug} href={href(q, { section: s.slug, type: undefined })} className={chip(q.section === s.slug)}>{s.name}</Link>
        ))}
      </Group>
      {shownTypes.length > 0 && (
        <Group title="Type">
          <Link href={href(q, { type: undefined })} className={chip(!q.type)}>All</Link>
          {shownTypes.map((t) => (
            <Link key={t.slug} href={href(q, { type: t.slug })} className={chip(q.type === t.slug)}>{t.name}</Link>
          ))}
        </Group>
      )}
      <Group title="Purity">
        <Link href={href(q, { karat: undefined })} className={chip(!q.karat)}>Any</Link>
        {KARATS.map((k) => (
          <Link key={k} href={href(q, { karat: String(k) })} className={chip(q.karat === String(k))}>{k}K</Link>
        ))}
      </Group>
      <Group title="Price">
        {PRICE_BANDS.map((b) => (
          <Link key={b.label} href={href(q, { min: b.min, max: b.max })} className={chip((q.min ?? "") === (b.min ?? "") && (q.max ?? "") === (b.max ?? ""))}>
            {b.label}
          </Link>
        ))}
      </Group>
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-widest text-muted">{title}</h3>
      <div className="flex flex-wrap gap-2">{children}</div>
    </section>
  );
}

export { href as shopHref };
