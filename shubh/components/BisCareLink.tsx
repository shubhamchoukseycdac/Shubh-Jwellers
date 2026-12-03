"use client";
import { useEffect, useState } from "react";
import { BadgeCheck } from "lucide-react";
import { BIS_CARE } from "@/lib/site-config";

/** Opens the App Store on iPhones and iPads, Google Play everywhere else. */
export default function BisCareLink() {
  // Shows the BIS Care logo as soon as public/brand/bis-care.png exists; until then a neutral badge.
  const [logoOk, setLogoOk] = useState(false);
  useEffect(() => {
    const img = new window.Image();
    img.onload = () => setLogoOk(true);
    img.src = BIS_CARE.logo;
  }, []);
  const open = (e: React.SyntheticEvent) => {
    const ios = /iPhone|iPad|iPod/i.test(navigator.userAgent);
    (e.currentTarget as HTMLAnchorElement).href = ios ? BIS_CARE.ios : BIS_CARE.play;
  };
  return (
    <a
      href={BIS_CARE.play} onClick={open} onFocus={open} onMouseEnter={open} onTouchStart={open}
      target="_blank" rel="noopener noreferrer"
      className="flex items-center gap-3 rounded-2xl border border-line bg-white p-3.5 transition hover:border-gold hover:shadow-md"
    >
      {logoOk ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={BIS_CARE.logo} alt="BIS Care app logo" width={44} height={44}
          className="h-11 w-11 shrink-0 rounded-xl object-contain" />
      ) : (
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-maroon text-gold-light"><BadgeCheck size={22} /></span>
      )}
      <span className="text-sm">
        <span className="block font-semibold text-maroon">Click here to download the BIS Care App.</span>
        <span className="text-xs text-muted">Scan the hallmark (HUID) to check this piece is genuine.</span>
      </span>
    </a>
  );
}
