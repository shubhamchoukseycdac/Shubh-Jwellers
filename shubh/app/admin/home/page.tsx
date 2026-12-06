"use client";
import { useCallback, useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { revalidateSite, slugify } from "@/lib/admin";
import { friendlyError, supabase } from "@/lib/supabase";
import { toast } from "@/lib/toast";
import ProductPicker, { type PickProduct } from "@/components/admin/ProductPicker";

interface Sec { id: string; slug: string; heading: string; subheading: string | null; kind: string; active: boolean; sort_order: number; ids: string[] }

const KINDS: Record<string, string> = {
  products: "Products I pick",
  new: "Newest products (automatic)",
  collections: "Cards for my collections",
};

export default function HomeSectionsAdmin() {
  const [rows, setRows] = useState<Sec[]>([]);
  const [products, setProducts] = useState<PickProduct[]>([]);
  const [heading, setHeading] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const sb = supabase();
    const [s, p] = await Promise.all([
      sb.from("home_sections").select("id, slug, heading, subheading, kind, active, sort_order, home_section_products(product_id, sort_order)").order("sort_order"),
      sb.from("products").select("id, name, product_images(url, sort_order)").order("name"),
    ]);
    if (s.error) return setError(friendlyError(s.error.message));
    setRows((s.data ?? []).map((x: any) => ({
      ...x, ids: [...(x.home_section_products ?? [])].sort((a: any, b: any) => a.sort_order - b.sort_order).map((y: any) => y.product_id),
    })));
    setProducts((p.data ?? []).map((x: any) => ({
      id: x.id, name: x.name, image: [...(x.product_images ?? [])].sort((a: any, b: any) => a.sort_order - b.sort_order)[0]?.url,
    })));
  }, []);
  useEffect(() => { load(); }, [load]);

  const patch = async (id: string, p: Partial<Sec>) => {
    setRows((r) => r.map((x) => (x.id === id ? { ...x, ...p } : x)));
    const { ids, ...db } = p as any;
    const { error } = await supabase().from("home_sections").update(db).eq("id", id);
    if (error) return setError(friendlyError(error.message));
    setError(""); toast.success("Saved. The change is live on the store."); revalidateSite();
  };
  const setIds = async (s: Sec, ids: string[]) => {
    setRows((r) => r.map((x) => (x.id === s.id ? { ...x, ids } : x)));
    const sb = supabase();
    await sb.from("home_section_products").delete().eq("section_id", s.id);
    if (ids.length) {
      const { error } = await sb.from("home_section_products").insert(ids.map((product_id, i) => ({ section_id: s.id, product_id, sort_order: i })));
      if (error) return setError(friendlyError(error.message));
    }
    toast.success("Saved. The change is live on the store.");
    revalidateSite();
  };
  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!heading.trim()) return;
    const { error } = await supabase().from("home_sections").insert({
      heading: heading.trim(), slug: slugify(heading) || `section-${Date.now()}`, kind: "products", sort_order: rows.length + 1,
    });
    if (error) return setError(friendlyError(error.message));
    setHeading(""); toast.success("Section added."); load();
  };
  const move = async (i: number, d: -1 | 1) => {
    const a = rows[i], b = rows[i + d];
    if (!b) return;
    await Promise.all([patch(a.id, { sort_order: b.sort_order }), patch(b.id, { sort_order: a.sort_order })]);
    load();
  };
  const del = async (s: Sec) => {
    if (!confirm(`Delete the section "${s.heading}"?`)) return;
    await supabase().from("home_sections").delete().eq("id", s.id);
    toast.success("Deleted."); revalidateSite(); load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold text-maroon">Home page sections</h1>
        <p className="mt-1 text-sm text-muted">These appear below “Shop by category”, in this order. A “products I pick” section with nothing chosen shows a rotating selection until you choose.</p>
      </div>
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      <form onSubmit={add} className="flex max-w-md gap-2">
        <input className="field" placeholder="New section heading, e.g. Wedding Edit" value={heading} onChange={(e) => setHeading(e.target.value)} />
        <button className="btn">Add</button>
      </form>
      {rows.map((s, i) => (
        <section key={s.id} className="space-y-4 rounded-3xl border border-line bg-white p-5">
          <div className="grid gap-3 md:grid-cols-3">
            <label className="text-sm">Heading
              <input className="field mt-1" defaultValue={s.heading} onBlur={(e) => e.target.value !== s.heading && patch(s.id, { heading: e.target.value })} />
            </label>
            <label className="text-sm md:col-span-2">Sub heading
              <input className="field mt-1" defaultValue={s.subheading ?? ""} onBlur={(e) => patch(s.id, { subheading: e.target.value })} />
            </label>
            <label className="text-sm">Shows
              <select className="field mt-1" value={s.kind} onChange={(e) => patch(s.id, { kind: e.target.value })}>
                {Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <label className="flex items-center gap-2 self-end pb-3 text-sm">
              <input type="checkbox" checked={s.active} onChange={(e) => patch(s.id, { active: e.target.checked })} /> Visible
            </label>
            <div className="flex items-end justify-end gap-2">
              <button className="btn-ghost" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp size={16} /></button>
              <button className="btn-ghost" aria-label="Move down" disabled={i === rows.length - 1} onClick={() => move(i, 1)}><ArrowDown size={16} /></button>
              <button className="btn-ghost text-red-700" aria-label="Delete section" onClick={() => del(s)}><Trash2 size={16} /></button>
            </div>
          </div>
          {s.kind === "products" && <ProductPicker all={products} selected={s.ids} onChange={(ids) => setIds(s, ids)} />}
          {s.kind === "new" && <p className="text-sm text-muted">Always shows the 8 most recently added products. Nothing to pick.</p>}
          {s.kind === "collections" && <p className="text-sm text-muted">Shows a card for every visible collection. Manage them under Collections.</p>}
        </section>
      ))}
    </div>
  );
}
