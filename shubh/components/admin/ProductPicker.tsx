"use client";
import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, X } from "lucide-react";

export interface PickProduct { id: string; name: string; image?: string }

/** Choose products for a collection or home section: search, tick, reorder. */
export default function ProductPicker({
  all, selected, onChange,
}: { all: PickProduct[]; selected: string[]; onChange: (ids: string[]) => void }) {
  const [q, setQ] = useState("");
  const byId = useMemo(() => new Map(all.map((p) => [p.id, p])), [all]);
  const matches = all.filter((p) => !selected.includes(p.id) && p.name.toLowerCase().includes(q.toLowerCase())).slice(0, 12);
  const move = (i: number, d: -1 | 1) => {
    const n = [...selected]; const j = i + d;
    if (j < 0 || j >= n.length) return;
    [n[i], n[j]] = [n[j], n[i]];
    onChange(n);
  };
  const thumb = (p?: PickProduct) => p?.image
    // eslint-disable-next-line @next/next/no-img-element
    ? <img src={p.image} alt="" className="h-9 w-9 rounded object-cover" />
    : <span className="h-9 w-9 rounded bg-cream" />;

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div>
        <p className="mb-1 text-sm font-medium">Chosen ({selected.length})</p>
        <ul className="divide-y divide-line rounded-xl border border-line">
          {selected.map((id, i) => (
            <li key={id} className="flex items-center gap-2 p-2 text-sm">
              {thumb(byId.get(id))}
              <span className="flex-1 truncate">{byId.get(id)?.name ?? "Removed product"}</span>
              <button type="button" aria-label="Move up" onClick={() => move(i, -1)}><ArrowUp size={15} /></button>
              <button type="button" aria-label="Move down" onClick={() => move(i, 1)}><ArrowDown size={15} /></button>
              <button type="button" aria-label="Remove" className="text-red-700" onClick={() => onChange(selected.filter((x) => x !== id))}><X size={15} /></button>
            </li>
          ))}
          {!selected.length && <li className="p-3 text-sm text-muted">Nothing chosen yet.</li>}
        </ul>
      </div>
      <div>
        <p className="mb-1 text-sm font-medium">Add products</p>
        <input className="field" placeholder="Search by name" value={q} onChange={(e) => setQ(e.target.value)} />
        <ul className="mt-2 divide-y divide-line rounded-xl border border-line">
          {matches.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => onChange([...selected, p.id])} className="flex w-full items-center gap-2 p-2 text-left text-sm hover:bg-cream">
                {thumb(p)}<span className="flex-1 truncate">{p.name}</span><span className="text-xs text-maroon">Add</span>
              </button>
            </li>
          ))}
          {!matches.length && <li className="p-3 text-sm text-muted">No more matches.</li>}
        </ul>
      </div>
    </div>
  );
}
