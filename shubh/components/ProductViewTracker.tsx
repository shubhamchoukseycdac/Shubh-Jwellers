"use client";
import { useEffect } from "react";
import { rememberView, track } from "@/lib/track";

/** Renders nothing. Notes that this piece was viewed (on the device always, on our servers only with consent). */
export default function ProductViewTracker({ slug, type }: { slug: string; type: string }) {
  useEffect(() => {
    rememberView(slug, type);
    track("view", { slug });
  }, [slug, type]);
  return null;
}
