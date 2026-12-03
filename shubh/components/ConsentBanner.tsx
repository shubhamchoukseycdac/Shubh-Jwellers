"use client";
import Link from "next/link";
import { setConsent, useConsent } from "@/lib/consent";

export default function ConsentBanner() {
  const c = useConsent();
  if (c !== null) return null;
  return (
    <div role="region" aria-label="Personalisation choice"
      className="fixed inset-x-3 bottom-3 z-[80] mx-auto max-w-2xl rounded-2xl border border-line bg-white p-4 shadow-2xl sm:bottom-5">
      <p className="text-sm font-semibold text-maroon">Make Shubh yours?</p>
      <p className="mt-1 text-xs leading-relaxed text-muted">
        If you agree, we remember the pieces you view, search, save and add to your cart. We use this to suggest jewellery you may like
        and so our team can help if you need it. You can change this any time in your account.{" "}
        <Link href="/privacy" className="underline">Privacy</Link>
      </p>
      <div className="mt-3 flex gap-2">
        <button className="btn flex-1 sm:flex-none" onClick={() => setConsent("yes")}>Yes, personalise</button>
        <button className="btn-ghost flex-1 sm:flex-none" onClick={() => setConsent("no")}>No thanks</button>
      </div>
    </div>
  );
}
