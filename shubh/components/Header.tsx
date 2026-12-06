"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Baby, ChevronDown, Coins, Crown, Gem, LayoutGrid, Menu, Repeat, Search, Sparkles, Store, TrendingUp, X } from "lucide-react";
import HeaderActions from "./HeaderActions";
import TypeThumb from "./TypeThumb";
import type { JewelryType, Section } from "@/lib/types";

const LINKS = [
  { href: "/collections", label: "Collections", Icon: LayoutGrid },
  { href: "/exchange", label: "Gold Exchange", Icon: Repeat },
  { href: "/gold-rate", label: "Gold Rate", Icon: TrendingUp },
];

/** A small gold line icon for each section, chosen by its name (new sections get a gem). */
const sectionIcon = (name: string) => {
  const n = name.toLowerCase();
  if (/kid|child|baby/.test(n)) return Baby;
  if (/coin|bar|bullion/.test(n)) return Coins;
  if (/^men|\bmen\b|gent/.test(n) && !/women/.test(n)) return Crown;
  if (/women|ladies|bridal/.test(n)) return Sparkles;
  return Gem;
};
const NavIcon = ({ Icon }: { Icon: React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }> }) => (
  <Icon size={18} strokeWidth={1.5} className="text-gold transition group-hover/nav:scale-110" />
);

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
        <ul className="mx-auto flex max-w-7xl items-center justify-center gap-7 px-4 text-sm font-medium">
          <li><Link href="/shop" className="group/nav flex items-center gap-2 py-3 hover:text-gold"><NavIcon Icon={Gem} /> All Jewellery</Link></li>
          {sections.map((s) => (
            <li key={s.slug} onMouseEnter={() => openMenu(s.slug)} onMouseLeave={closeMenu}>
              <Link href={`/shop?section=${s.slug}`} className={`group/nav flex items-center gap-2 py-3 hover:text-gold ${menu === s.slug ? "text-gold" : ""}`}>
                <NavIcon Icon={sectionIcon(s.name)} /> {s.name} <ChevronDown size={14} className={`-ml-0.5 transition ${menu === s.slug ? "rotate-180" : ""}`} />
              </Link>
            </li>
          ))}
          {LINKS.map((l) => (
            <li key={l.href}><Link href={l.href} className="group/nav flex items-center gap-2 py-3 hover:text-gold"><NavIcon Icon={l.Icon} /> {l.label}</Link></li>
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
      {drawer && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 z-[60] lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button className="absolute inset-0 bg-black/50" aria-label="Close menu" onClick={() => setDrawer(false)} />
          <div className="absolute inset-y-0 left-0 flex w-[86%] max-w-sm flex-col overflow-y-auto bg-ivory shadow-2xl">
            <div className="flex items-center justify-between border-b border-line p-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/shubh-wordmark.png" alt="Shubh" width={110} height={37} className="h-8 w-auto" />
              <button className="rounded-full p-2 hover:bg-cream" aria-label="Close menu" onClick={() => setDrawer(false)}><X size={22} /></button>
            </div>
            <ul className="p-2 text-[15px] font-medium">
              <li className="mb-2 grid grid-cols-2 gap-2 px-2 pt-1">
                <Link href="/shop?q=diamond" className="flex items-center justify-center gap-2 rounded-xl bg-cream py-2.5 text-sm text-maroon"><Gem size={17} strokeWidth={1.6} /> Diamond</Link>
                <Link href="/exchange" className="flex items-center justify-center gap-2 rounded-xl bg-cream py-2.5 text-sm text-maroon"><Store size={17} strokeWidth={1.6} /> Stores</Link>
              </li>
              <li><Link href="/shop" className="flex items-center gap-3 rounded-xl px-4 py-3 hover:bg-cream"><Gem size={19} strokeWidth={1.5} className="text-gold" /> All Jewellery</Link></li>
              {sections.map((s) => {
                const SIcon = sectionIcon(s.name);
                return (
                <li key={s.slug}>
                  <button onClick={() => setOpen(open === s.slug ? null : s.slug)} aria-expanded={open === s.slug}
                    className="flex w-full items-center justify-between rounded-xl px-4 py-3 hover:bg-cream">
                    <span className="flex items-center gap-3"><SIcon size={19} strokeWidth={1.5} className="text-gold" /> {s.name}</span> <ChevronDown size={18} className={`transition ${open === s.slug ? "rotate-180" : ""}`} />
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
                );
              })}
              {LINKS.map((l) => (
                <li key={l.href}><Link href={l.href} className="flex items-center gap-3 rounded-xl px-4 py-3 hover:bg-cream"><l.Icon size={19} strokeWidth={1.5} className="text-gold" /> {l.label}</Link></li>
              ))}
            </ul>
          </div>
        </div>,
        document.body
      )}
    </header>
  );
}
