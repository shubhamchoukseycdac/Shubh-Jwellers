"use client";
import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import BrandLoader from "./BrandLoader";

/**
 * A thin gold bar at the top that starts the instant a link is clicked and finishes when the new
 * page arrives, so a tap never feels ignored, even while the server is still working.
 */
export default function NavProgress() {
  const pathname = usePathname();
  const search = useSearchParams();
  const [state, setState] = useState<"idle" | "loading" | "done">("idle");
  const [slow, setSlow] = useState(false); // still waiting after a moment: show the brand loader

  // the new page arrived
  useEffect(() => {
    setState((s) => (s === "loading" ? "done" : s));
    const t = setTimeout(() => setState("idle"), 450);
    return () => clearTimeout(t);
  }, [pathname, search]);

  // Safety net: if the page never changes (a tap that did not navigate), clear the loader after 8 s.
  useEffect(() => {
    if (state !== "loading") return;
    const t = setTimeout(() => setState("idle"), 8000);
    return () => clearTimeout(t);
  }, [state]);

  // Fast pages never see the loader; a slow one shows it after 350 ms so the screen never looks frozen.
  useEffect(() => {
    if (state !== "loading") { setSlow(false); return; }
    const t = setTimeout(() => setSlow(true), 400);
    return () => clearTimeout(t);
  }, [state]);

  // a link was clicked
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const el = e.target as Element | null;
      // A button, field or heart that sits inside a card's link does not change the page: no loader for those.
      if (el?.closest?.("button, [role='button'], input, select, textarea, label, [data-no-nav]")) return;
      const a = el?.closest?.("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname && url.search === location.search) return;
      setState("loading");
    };
    // capture phase: Next's <Link> calls preventDefault, which a normal listener would see too late
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  const cls =
    state === "loading" ? "w-[85%] opacity-100 transition-[width] duration-[8000ms] ease-out"
    : state === "done" ? "w-full opacity-0 transition-[width,opacity] duration-300"
    : "w-0 opacity-0";
  return (
    <>
      <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-[3px]">
        <div className={`h-full bg-gradient-to-r from-gold via-gold-light to-gold ${cls}`} />
      </div>
      {slow && <BrandLoader overlay />}
    </>
  );
}
