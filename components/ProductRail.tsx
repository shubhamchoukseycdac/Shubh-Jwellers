"use client";
import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

/** A horizontally scrolling row (swipe on phones, arrows on laptops) that snaps card by card. */
export default function ProductRail({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const scroll = (dir: number) => {
    const el = ref.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: "smooth" });
  };
  const arrow = "absolute top-[38%] z-10 hidden h-11 w-11 place-items-center rounded-full bg-white shadow-lg ring-1 ring-line transition hover:scale-110 md:grid";
  return (
    <div className="relative">
      <div ref={ref}
        className="hide-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-4 pb-2 [&>*]:w-[62%] [&>*]:shrink-0 [&>*]:snap-start sm:[&>*]:w-[40%] md:[&>*]:w-[30%] lg:[&>*]:w-[23.5%]">
        {children}
      </div>
      <button onClick={() => scroll(-1)} aria-label="Scroll left" className={`${arrow} -left-5`}><ChevronLeft size={22} /></button>
      <button onClick={() => scroll(1)} aria-label="Scroll right" className={`${arrow} -right-5`}><ChevronRight size={22} /></button>
    </div>
  );
}
