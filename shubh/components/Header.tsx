"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, Menu, Search, X } from "lucide-react";
import HeaderActions from "./HeaderActions";
import TypeThumb from "./TypeThumb";
import type { JewelryType, Section } from "@/lib/types";

const LINKS = [
  { href: "/collections", label: "Collections" },
  { href: "/exchange", label: "Gold Exchange" },
  { href: "/gold-rate", label: "Gold Rate" },
];

export default function Header({ sections, types }: { sections: Section[]; types: JewelryType[] }) {
  const pathname = usePathname();
  const [menu, setMenu] = useState<string | null>(null);
  const [drawer, setDrawer] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => { setMenu(null); setDrawer(false); }, [pathname]);
  useEffect(() => {
    document.body.style.overflow = drawer ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [drawer]);

  const openMenu = (s: string) => { if (timer.current) clearTimeout(timer.current); setMenu(s); };
  const closeMenu = () => { timer.current = setTimeout(() => setMenu(null), 140); };
  const typesOf = (s: string) => types.filter((t) => t.section_slug === s);

  const search = (
    <form action="/shop" role="search" className="flex w-full items-center rounded-full border border-line bg-white px-3 focus-within:border-gold">
      <Search size={16} className="text-muted" aria-hidden />
      <input name="q" placeholder="Search necklaces, rings, bangles…" aria-label="Search jewellery"
        className="w-full bg-transparent px-2 py-2.5 text-sm outline-none placeholder:text-muted/70" />
    </form>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-ivory/95 backdrop-blur" onMouseLeave={closeMenu}>
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2.5 sm:gap-6">
        <button className="rounded-full p-2 hover:bg-cream lg:hidden" aria-label="Open menu" onClick={() => setDrawer(true)}>
          <Menu size={22} />
        </button>
        <Link href="/" aria-label="Shubh Jewellers, home" className="shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/shubh-wordmark.png" alt="Shubh" width={132} height={45} fetchPriority="high" className="h-9 w-auto sm:h-11" />
        </Link>
        <div className="mx-auto hidden w-full max-w-xl md:block">{search}</div>
        <div className="ml-auto md:ml-0"><HeaderActions /></div>
      </div>
      <div className="px-4 pb-2.5 md:hidden">{search}</div>

      {/* desktop navigation */}
      <nav className="hidden border-t border-line lg:block" aria-label="Main">
        <ul className="mx-auto flex max-w-7xl items-center justify-center gap-8 px-4 text-sm font-medium">
          <li><Link href="/shop" className="block py-3 hover:text-gold">All Jewellery</Link></li>
          {sections.map((s) => (
            <li key={s.slug} onMouseEnter={() => openMenu(s.slug)} onMouseLeave={closeMenu}>
              <Link href={`/shop?section=${s.slug}`} className={`flex items-center gap-1 py-3 hover:text-gold ${menu === s.slug ? "text-gold" : ""}`}>
                {s.name} <ChevronDown size={14} className={`transition ${menu === s.slug ? "rotate-180" : ""}`} />
              </Link>
            </li>
          ))}
          {LINKS.map((l) => (
            <li key={l.href}><Link href={l.href} className="block py-3 hover:text-gold">{l.label}</Link></li>
          ))}
        </ul>
      </nav>

      {menu && (
        <div onMouseEnter={() => openMenu(menu)} onMouseLeave={closeMenu}
          className="absolute inset-x-0 top-full hidden border-b border-line bg-white shadow-2xl lg:block">
          <div className="mx-auto grid max-w-7xl grid-cols-6 gap-5 px-6 py-6">
            {typesOf(menu).map((t) => (
              <Link key={t.slug} href={`/shop?section=${menu}&type=${t.slug}`} className="group text-center">
                <div className="mx-auto aspect-square w-24 overflow-hidden rounded-2xl border border-line transition group-hover:border-gold">
                  <TypeThumb type={t} className="transition duration-500 group-hover:scale-110" />
                </div>
                <p className="mt-2 text-sm font-medium group-hover:text-maroon">{t.name}</p>
              </Link>
            ))}
            <Link href={`/shop?section=${menu}`} className="grid place-items-center rounded-2xl bg-cream text-sm font-semibold text-maroon hover:bg-gold-light/40">
              View all →
            </Link>
          </div>
        </div>
      )}

      {/* mobile drawer */}
      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button className="absolute inset-0 bg-black/50" aria-label="Close menu" onClick={() => setDrawer(false)} />
          <div className="absolute inset-y-0 left-0 flex w-[86%] max-w-sm flex-col overflow-y-auto bg-ivory shadow-2xl">
            <div className="flex items-center justify-between border-b border-line p-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/shubh-wordmark.png" alt="Shubh" width={110} height={37} className="h-8 w-auto" />
              <button className="rounded-full p-2 hover:bg-cream" aria-label="Close menu" onClick={() => setDrawer(false)}><X size={22} /></button>
            </div>
            <ul className="p-2 text-[15px] font-medium">
              <li><Link href="/shop" className="block rounded-xl px-4 py-3 hover:bg-cream">All Jewellery</Link></li>
              {sections.map((s) => (
                <li key={s.slug}>
                  <button onClick={() => setOpen(open === s.slug ? null : s.slug)} aria-expanded={open === s.slug}
                    className="flex w-full items-center justify-between rounded-xl px-4 py-3 hover:bg-cream">
                    {s.name} <ChevronDown size={18} className={`transition ${open === s.slug ? "rotate-180" : ""}`} />
                  </button>
                  {open === s.slug && (
                    <div className="grid grid-cols-3 gap-3 px-3 pb-3">
                      {typesOf(s.slug).map((t) => (
                        <Link key={t.slug} href={`/shop?section=${s.slug}&type=${t.slug}`} className="text-center text-xs">
                          <div className="aspect-square overflow-hidden rounded-xl border border-line"><TypeThumb type={t} /></div>
                          <span className="mt-1 block">{t.name}</span>
                        </Link>
                      ))}
                      <Link href={`/shop?section=${s.slug}`} className="col-span-3 rounded-xl bg-cream py-2 text-center text-sm text-maroon">View all {s.name}</Link>
                    </div>
                  )}
                </li>
              ))}
              {LINKS.map((l) => (
                <li key={l.href}><Link href={l.href} className="block rounded-xl px-4 py-3 hover:bg-cream">{l.label}</Link></li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </header>
  );
}
