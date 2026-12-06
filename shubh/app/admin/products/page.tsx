"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { BUCKET, revalidateSite, storagePathFromUrl } from "@/lib/admin";
import { calculatePrice, inr } from "@/lib/pricing";
import { supabase } from "@/lib/supabase";
import { toast } from "@/lib/toast";
import DangerDialog from "@/components/admin/DangerDialog";

export default function ProductsAdmin() {
  const [rows, setRows] = useState<any[] | null>(null);
  const [rates, setRates] = useState<Record<number, number>>({});
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [doomed, setDoomed] = useState<any | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    const sb = supabase();
    const [p, r] = await Promise.all([
      sb.from("products")
        .select("id, slug, name, karat, weight_g, making_charge_pct, featured, in_stock, stock_qty, active, sections(name), jewelry_types(name), product_images(url, sort_order), product_charges(amount)")
        .order("created_at", { ascending: false }),
      sb.from("latest_gold_rates").select("karat, rate_per_gram"),
    ]);
    if (p.error) setError(p.error.message);
    setRows(p.data ?? []);
    setRates(Object.fromEntries((r.data ?? []).map((x: any) => [x.karat, Number(x.rate_per_gram)])));
  }, []);
  useEffect(() => { load(); }, [load]);

  const one = (x: any) => (Array.isArray(x) ? x[0] : x);

  const toggle = async (id: string, field: "active" | "in_stock", value: boolean) => {
    const { error } = await supabase().from("products").update({ [field]: value }).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success(field === "active" ? (value ? "Now visible in the shop." : "Hidden from the shop.") : (value ? "Marked in stock." : "Marked out of stock."));
    await revalidateSite();
    load();
  };

  const remove = async (row: any) => {
    setDeleting(true);
    const sb = supabase();
    const paths = (row.product_images ?? []).map((i: any) => storagePathFromUrl(i.url)).filter(Boolean) as string[];
    const { error } = await sb.from("products").delete().eq("id", row.id);
    setDeleting(false);
    if (error) return toast.error(error.message.includes("foreign key") ? "This product is in past orders, so it can't be deleted. Hide it instead (untick Visible)." : error.message);
    if (paths.length) await sb.storage.from(BUCKET).remove(paths);
    toast.success(`"${row.name}" deleted.`);
    setDoomed(null);
    await revalidateSite();
    load();
  };

  const shown = (rows ?? []).filter((r) => r.name.toLowerCase().includes(q.toLowerCase()));

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-3xl font-bold text-maroon">Products</h1>
        <div className="flex gap-2">
          <input className="field w-48" placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} />
          <Link href="/admin/products/new" className="btn inline-flex items-center gap-1.5"><Plus size={16} /> Add product</Link>
        </div>
      </div>
      {error && <p role="alert" className="mb-3 rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}

      <div className="overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="w-full text-sm">
          <thead className="bg-cream text-left text-xs uppercase tracking-wider text-muted">
            <tr><th className="p-3">Product</th><th className="p-3">Category</th><th className="p-3">Spec</th><th className="p-3">Price</th><th className="p-3">Visible</th><th className="p-3">Stock</th><th className="p-3" /></tr>
          </thead>
          <tbody>
            {rows === null && <tr><td colSpan={7} className="p-6 text-center text-muted">Loading…</td></tr>}
            {rows && !shown.length && <tr><td colSpan={7} className="p-8 text-center text-muted">No products yet. Add your first one.</td></tr>}
            {shown.map((r) => {
              const img = [...(r.product_images ?? [])].sort((a: any, b: any) => a.sort_order - b.sort_order)[0]?.url;
              const rate = rates[r.karat];
              return (
                <tr key={r.id} className="border-t border-line">
                  <td className="p-3">
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-line bg-cream">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {img && <img src={img} alt="" className="h-full w-full object-cover" />}
                      </div>
                      <div><p className="font-medium">{r.name}</p>{r.featured && <p className="text-xs text-gold">Featured</p>}</div>
                    </div>
                  </td>
                  <td className="p-3 text-muted">{one(r.sections)?.name} · {one(r.jewelry_types)?.name}</td>
                  <td className="p-3 tabular-nums">{r.karat}K · {Number(r.weight_g)} g · {Number(r.making_charge_pct)}%</td>
                  <td className="p-3 font-medium tabular-nums">{rate ? inr(calculatePrice(Number(r.weight_g), rate, Number(r.making_charge_pct), (r.product_charges ?? []).map((c: any) => ({ kind: "other" as const, label: "", amount: Number(c.amount) }))).total) : "–"}</td>
                  <td className="p-3"><input type="checkbox" aria-label="Visible in shop" checked={r.active} onChange={(e) => toggle(r.id, "active", e.target.checked)} /></td>
                  <td className="p-3">
                    <label className="flex items-center gap-2"><input type="checkbox" aria-label="In stock" checked={r.in_stock} onChange={(e) => toggle(r.id, "in_stock", e.target.checked)} />
                      <span className={`text-xs ${r.stock_qty != null && r.stock_qty <= 2 ? "font-semibold text-red-700" : "text-muted"}`}>{r.stock_qty == null ? "1 piece" : `${r.stock_qty} left`}</span></label>
                  </td>
                  <td className="whitespace-nowrap p-3 text-right">
                    <Link href={`/admin/products/${r.id}`} className="mr-3 text-maroon underline">Edit</Link>
                    <button onClick={() => setDoomed(r)} className="text-red-700 underline">Delete</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <DangerDialog open={!!doomed} title={`Delete "${doomed?.name}"?`} confirmWord="DELETE" confirmLabel="Delete product permanently"
        busy={deleting} onCancel={() => setDoomed(null)} onConfirm={() => remove(doomed)}>
        <p className="font-semibold text-red-800">This cannot be undone.</p>
        <p>The product and all its photos will be removed from the store. If you may sell it again, close this and untick <b>Visible</b> instead.</p>
      </DangerDialog>
    </div>
  );
}
