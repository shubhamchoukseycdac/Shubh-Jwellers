import Link from "next/link";
import { TAGLINE } from "@/lib/site-config";
import type { Section } from "@/lib/types";

export default function Footer({ sections }: { sections: Section[] }) {
  return (
    <footer className="mt-24 bg-maroon-dark text-ivory/80">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/shubh-logo-full.png" alt="Shubh Jewellers" width={140} height={102} loading="lazy" className="h-24 w-auto" />
          <p className="mt-4 max-w-xs text-sm">{TAGLINE}</p>
        </div>
        <div className="text-sm">
          <p className="mb-3 font-semibold text-ivory">Shop</p>
          <ul className="space-y-2">
            <li><Link href="/shop" className="hover:text-gold-light">All jewellery</Link></li>
            {sections.map((s) => <li key={s.slug}><Link href={`/shop?section=${s.slug}`} className="hover:text-gold-light">{s.name}</Link></li>)}
            <li><Link href="/collections" className="hover:text-gold-light">Collections</Link></li>
          </ul>
        </div>
        <div className="text-sm">
          <p className="mb-3 font-semibold text-ivory">Gold</p>
          <ul className="space-y-2">
            <li><Link href="/stores" className="hover:text-gold-light">Our stores</Link></li>
            <li><Link href="/exchange" className="hover:text-gold-light">Gold exchange</Link></li>
            <li><Link href="/gold-rate" className="hover:text-gold-light">Today&apos;s gold rate</Link></li>
            <li><Link href="/orders" className="hover:text-gold-light">My orders</Link></li>
          </ul>
        </div>
        <div className="text-sm">
          <p className="mb-3 font-semibold text-ivory">How we price</p>
          <p>Weight × today&apos;s gold rate + making charges + 3% GST. Every number is shown on the product page.</p>
        </div>
      </div>
      <p className="border-t border-white/10 py-4 text-center text-xs">
        © {new Date().getFullYear()} Shubh Jewellers · <Link href="/admin" className="underline-offset-2 hover:underline">Admin</Link>
      </p>
    </footer>
  );
}
