"use client";
import { useRouter } from "next/navigation";

export default function SortSelect({ value, base }: { value: string; base: string }) {
  const router = useRouter();
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="text-muted">Sort</span>
      <select
        value={value}
        onChange={(e) => router.push(`${base}${base.includes("?") ? "&" : "?"}sort=${e.target.value}`)}
        className="rounded-lg border border-line bg-white px-3 py-2 outline-none focus:border-gold"
      >
        <option value="featured">Featured</option>
        <option value="price-asc">Price: low to high</option>
        <option value="price-desc">Price: high to low</option>
        <option value="weight-desc">Heaviest first</option>
      </select>
    </label>
  );
}
