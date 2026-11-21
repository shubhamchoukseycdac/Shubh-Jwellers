import Link from "next/link";
import { Search } from "lucide-react";
import type { Section } from "@/lib/types";
import HeaderActions from "./HeaderActions";

export default function Header({ sections }: { sections: Section[] }) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-ivory/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3 sm:gap-8">
        <Link href="/" className="font-serif text-2xl font-bold tracking-[0.18em] text-maroon sm:text-3xl">
          AURUM
        </Link>
        <nav className="hidden items-center gap-6 text-sm font-medium sm:flex">
          <Link href="/shop" className="hover:text-gold">All jewellery</Link>
          {sections.map((s) => (
            <Link key={s.slug} href={`/shop?section=${s.slug}`} className="hover:text-gold">{s.name}</Link>
          ))}
        </nav>
        <form action="/shop" className="ml-auto flex w-full max-w-xs items-center rounded-full border border-line bg-white px-3 focus-within:border-gold">
          <Search size={16} className="text-muted" aria-hidden />
          <input
            name="q"
            placeholder="Search necklaces, rings…"
            aria-label="Search jewellery"
            className="w-full bg-transparent px-2 py-2 text-sm outline-none placeholder:text-muted/70"
          />
        </form>
        <HeaderActions />
      </div>
      <nav className="flex justify-center gap-6 border-t border-line py-2 text-sm font-medium sm:hidden">
        <Link href="/shop">All</Link>
        {sections.map((s) => (
          <Link key={s.slug} href={`/shop?section=${s.slug}`}>{s.name}</Link>
        ))}
      </nav>
    </header>
  );
}
