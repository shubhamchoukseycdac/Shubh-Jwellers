"use client";
import { useCallback, useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { revalidateSite } from "@/lib/admin";
import { friendlyError, supabase } from "@/lib/supabase";
import { toast } from "@/lib/toast";

interface Store { id: string; city: string; name: string; address: string | null; phone: string | null; active: boolean; sort_order: number }

export default function StoresAdmin() {
  const [rows, setRows] = useState<Store[]>([]);
  const [city, setCity] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const { data, error } = await supabase().from("stores").select("*").order("sort_order");
    if (error) return setError(friendlyError(error.message));
    setRows((data ?? []) as Store[]);
  }, []);
  useEffect(() => { load(); }, [load]);

  const patch = async (id: string, p: Partial<Store>) => {
    setRows((r) => r.map((x) => (x.id === id ? { ...x, ...p } : x)));
    const { error } = await supabase().from("stores").update(p).eq("id", id);
    if (error) return setError(friendlyError(error.message));
    setError(""); toast.success("Saved. The change is live on the store."); revalidateSite();
  };
  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!city.trim()) return;
    const { error } = await supabase().from("stores").insert({ city: city.trim(), name: `Shubh Jewellers, ${city.trim()}`, sort_order: rows.length + 1 });
    if (error) return setError(friendlyError(error.message));
    setCity(""); toast.success("Store added. Fill in its address and phone."); load(); revalidateSite();
  };
  const del = async (s: Store) => {
    if (!confirm(`Remove the ${s.city} store?`)) return;
    await supabase().from("stores").delete().eq("id", s.id);
    toast.success("Deleted."); revalidateSite(); load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold text-maroon">Exchange stores</h1>
        <p className="mt-1 text-sm text-muted">The cities listed on the gold exchange page. The exchange numbers (exchanges done, grams renewed) are in <code>lib/site-config.ts</code>.</p>
      </div>
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      <form onSubmit={add} className="flex max-w-md gap-2">
        <input className="field" placeholder="New city, e.g. Dhule" value={city} onChange={(e) => setCity(e.target.value)} />
        <button className="btn">Add city</button>
      </form>
      <div className="grid gap-4 md:grid-cols-2">
        {rows.map((s) => (
          <section key={s.id} className="space-y-2 rounded-3xl border border-line bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl font-semibold">{s.city}</h2>
              <button aria-label={`Remove ${s.city}`} onClick={() => del(s)} className="text-red-700"><Trash2 size={18} /></button>
            </div>
            <input className="field" defaultValue={s.name} placeholder="Store name" onBlur={(e) => patch(s.id, { name: e.target.value })} />
            <input className="field" defaultValue={s.address ?? ""} placeholder="Address" onBlur={(e) => patch(s.id, { address: e.target.value })} />
            <input className="field" defaultValue={s.phone ?? ""} placeholder="Phone" onBlur={(e) => patch(s.id, { phone: e.target.value })} />
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={s.active} onChange={(e) => patch(s.id, { active: e.target.checked })} /> Show on the exchange page</label>
          </section>
        ))}
      </div>
    </div>
  );
}
