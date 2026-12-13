"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import ProductArt from "./ProductArt";
import type { Banner } from "@/lib/types";

/**
 * Full-width auto-rotating banner. Every slide is one big link.
 * Phone: 4:3 box and the mobile image. Laptop and up: 8:3 box and the desktop image.
 */
/** How long each banner stays before the next one slides in. */
const AUTO_ROTATE_MS = 30_000; // 30 seconds

export default function HeroCarousel({ slides }: { slides: Banner[] }) {
  const n = slides.length;
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchX = useRef<number | null>(null);
  const go = useCallback((d: number) => setI((x) => (x + d + n) % n), [n]);

  // auto-advance every 30 s (AUTO_ROTATE_MS); restarts after any change; stops on hover/touch or reduced motion
  useEffect(() => {
    if (n < 2 || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => setI((x) => (x + 1) % n), AUTO_ROTATE_MS);
    return () => clearTimeout(t);
  }, [n, paused, i]);

  if (!n) return null;

  return (
    <section
      role="region" aria-roledescription="carousel" aria-label="Featured offers"
      className="relative w-full overflow-hidden bg-maroon-dark aspect-[4/3] md:max-h-[72vh] md:aspect-[8/3]"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)} onBlurCapture={() => setPaused(false)}
      onTouchStart={(e) => { touchX.current = e.touches[0].clientX; setPaused(true); }}
      onTouchEnd={(e) => {
        const start = touchX.current;
        touchX.current = null;
        setPaused(false);
        if (start == null) return;
        const dx = e.changedTouches[0].clientX - start;
        if (Math.abs(dx) > 45) go(dx < 0 ? 1 : -1);
      }}
      onKeyDown={(e) => { if (e.key === "ArrowLeft") go(-1); if (e.key === "ArrowRight") go(1); }}
    >
      {slides.map((s, idx) => {
        const active = idx === i;
        const hasImage = Boolean(s.image_url);
        const hasText = Boolean(s.title || s.subtitle || s.cta_label);
        return (
          <div key={s.id} aria-hidden={!active} aria-roledescription="slide" aria-label={`${idx + 1} of ${n}`}
            className={`absolute inset-0 transition-opacity duration-700 ${active ? "z-10 opacity-100" : "pointer-events-none z-0 opacity-0"}`}>
            <Link href={s.href} tabIndex={active ? 0 : -1} className="group block h-full w-full" aria-label={s.title || "Open offer"}>
              {hasImage ? (
                <picture>
                  {s.mobile_image_url && <source media="(max-width: 767px)" srcSet={s.mobile_image_url} />}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={s.image_url!} alt={s.title || "Offer"} draggable={false}
                    loading={idx === 0 ? "eager" : "lazy"} fetchPriority={idx === 0 ? "high" : "auto"} decoding="async"
                    className={`h-full w-full object-cover ${active ? "kenburns" : ""}`} />
                </picture>
              ) : (
                <div className="relative h-full w-full bg-gradient-to-br from-maroon-dark via-maroon to-[#8c2145]">
                  <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-gold-light/10 blur-3xl" />
                  <div className="absolute -bottom-32 left-1/3 h-96 w-96 rounded-full bg-gold/10 blur-3xl" />
                  <div className="absolute inset-y-0 right-0 flex w-[38%] items-center justify-center p-3 md:w-[42%] md:p-10">
                    <div className="floaty aspect-square h-[78%] max-h-[420px] overflow-hidden rounded-[2rem] border border-gold-light/30 shadow-2xl">
                      <ProductArt type={s.art ?? "necklaces"} karat={22} id={`hero-${s.id}`} className="h-full w-full" />
                    </div>
                  </div>
                </div>
              )}
              {hasImage && hasText && <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/25 to-transparent" />}
              {hasText && (
                <div className="absolute inset-0 flex items-center">
                  <div className="mx-auto w-full max-w-7xl px-5 md:px-10">
                    <div key={active ? "on" : "off"} className={`max-w-[58%] text-ivory md:max-w-xl ${active ? "hero-rise" : ""}`}>
                      {s.title && <h2 className="font-serif text-[1.6rem] font-bold leading-[1.05] sm:text-4xl md:text-6xl">{s.title}</h2>}
                      {s.subtitle && <p className="mt-2 text-xs text-ivory/85 sm:text-sm md:mt-4 md:text-lg">{s.subtitle}</p>}
                      {s.cta_label && (
                        <span className="gold-btn sheen mt-3 inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-maroon-dark shadow-lg sm:px-6 sm:py-3 sm:text-sm md:mt-7">
                          {s.cta_label} <ArrowRight size={15} />
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </Link>
          </div>
        );
      })}

      {n > 1 && (
        <>
          <button onClick={() => go(-1)} aria-label="Previous banner"
            className="absolute left-4 top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/85 shadow-lg backdrop-blur transition hover:scale-110 hover:bg-white md:grid">
            <ChevronLeft size={22} />
          </button>
          <button onClick={() => go(1)} aria-label="Next banner"
            className="absolute right-4 top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/85 shadow-lg backdrop-blur transition hover:scale-110 hover:bg-white md:grid">
            <ChevronRight size={22} />
          </button>
          <div className="absolute inset-x-0 bottom-3 z-20 flex justify-center gap-2 md:bottom-5">
            {slides.map((s, idx) => (
              <button key={s.id} onClick={() => setI(idx)} aria-label={`Go to banner ${idx + 1}`} aria-current={idx === i}
                className={`h-2 rounded-full transition-all duration-300 ${idx === i ? "w-8 bg-gold-light" : "w-2 bg-white/60 hover:bg-white"}`} />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
