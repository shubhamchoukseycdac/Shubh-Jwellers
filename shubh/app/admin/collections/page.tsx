"use client";
import { useCallback, useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { announce } from "@/lib/announce";
import { revalidateSite, slugify } from "@/lib/admin";
import { friendlyError, supabase } from "@/lib/supabase";
import { toast } from "@/lib/toast";
import ImageField from "@/components/admin/ImageField";
import ProductPicker, { type PickProduct } from "@/components/admin/ProductPicker";

interface Col { id: string; slug: string; name: string; description: string | null; image_url: string | null; active: boolean; ids: string[] }

export default function CollectionsAdmin() {
  const [rows, setRows] = useState<Col[]>([]);
  const [products, setProducts] = useState<PickProduct[]>([]);
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const sb = supabase();
    const [c, p] = await Promise.all([
      sb.from("collections").select("id, slug, name, description, image_url, active, collection_products(product_id, sort_order)").order("sort_order"),
      sb.from("products").select("id, name, product_images(url, sort_order)").order("name"),
    ]);
    if (c.error) return setError(friendlyError(c.error.message));
    setRows((c.data ?? []).map((x: any) => ({
      ...x, ids: [...(x.collection_products ?? [])].sort((a: any, b: any) => a.sort_order - b.sort_order).map((y: any) => y.product_id),
    })));
    setProducts((p.data ?? []).map((x: any) => ({
      id: x.id, name: x.name, image: [...(x.product_images ?? [])].sort((a: any, b: any) => a.sort_order - b.sort_order)[0]?.url,
    })));
  }, []);
  useEffect(() => { load(); }, [load]);

  const patch = async (id: string, p: Partial<Col>) => {
    setRows((r) => r.map((x) => (x.id === id ? { ...x, ...p } : x)));
    const { ids, ...db } = p as any;
    const { error } = await supabase().from("collections").update(db).eq("id", id);
    if (error) return setError(friendlyError(error.message));
    setError(""); toast.success("Saved. The change is live on the store."); revalidateSite();
  };
  const setIds = async (c: Col, ids: string[]) => {
    setRows((r) => r.map((x) => (x.id === c.id ? { ...x, ids } : x)));
    const sb = supabase();
    await sb.from("collection_products").delete().eq("collection_id", c.id);
    if (ids.length) {
      const { error } = await sb.from("collection_products").insert(ids.map((product_id, i) => ({ collection_id: c.id, product_id, sort_order: i })));
      if (error) return setError(friendlyError(error.message));
    }
    toast.success("Saved. The change is live on the store.");
    revalidateSite();
  };
  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const { error } = await supabase().from("collections").insert({ name: name.trim(), slug: slugify(name), sort_order: rows.length + 1 });
    if (error) return setError(friendlyError(error.message));
    setName(""); toast.success("Collection added."); load();
  };
  const del = async (c: Col) => {
    if (!confirm(`Delete collection "${c.name}"? The products stay.`)) return;
    await supabase().from("collections").delete().eq("id", c.id);
    toast.success("Deleted."); revalidateSite(); load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold text-maroon">Collections</h1>
        <p className="mt-1 text-sm text-muted">A collection is a hand-picked set of products with its own page (for example “Earring edit”). Point a banner at it, or show it under “Shubh Collections”.</p>
      </div>
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      <form onSubmit={add} className="flex max-w-md gap-2">
        <input className="field" placeholder="New collection name" value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn">Add</button>
      </form>
      {rows.map((c) => (
        <section key={c.id} className="space-y-4 rounded-3xl border border-line bg-white p-5">
          <div className="grid gap-4 md:grid-cols-[1fr_2fr]">
            <ImageField label="Cover image" value={c.image_url} folder="collections" maxSide={1400} aspect="aspect-[4/5]" onChange={(u) => patch(c.id, { image_url: u })} />
            <div className="space-y-3">
              <label className="block text-sm">Name
                <input className="field mt-1" defaultValue={c.name} onBlur={(e) => e.target.value !== c.name && patch(c.id, { name: e.target.value })} />
              </label>
              <label className="block text-sm">Short description
                <textarea className="field mt-1" rows={3} defaultValue={c.description ?? ""} onBlur={(e) => patch(c.id, { description: e.target.value })} />
              </label>
              <p className="text-xs text-muted">Page address: /collection/{c.slug}</p>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={c.active} onChange={(e) => patch(c.id, { active: e.target.checked })} /> Visible</label>
            </div>
          </div>
          <ProductPicker all={products} selected={c.ids} onChange={(ids) => setIds(c, ids)} />
          <button className="btn-ghost mr-2" onClick={async () => { const r = await announce("new_collection", { slug: c.slug }); alert(r.message); }}>Tell customers about this collection</button>
          <button className="btn-ghost text-red-700" onClick={() => del(c)}><Trash2 size={16} className="mr-1 inline" />Delete collection</button>
        </section>
      ))}
    </div>
  );
}
