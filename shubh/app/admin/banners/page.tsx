"use client";
import { useCallback, useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { revalidateSite } from "@/lib/admin";
import { friendlyError, supabase } from "@/lib/supabase";
import { toast } from "@/lib/toast";
import ImageField from "@/components/admin/ImageField";

interface Banner {
  id: string; title: string | null; subtitle: string | null; cta_label: string | null;
  image_url: string | null; mobile_image_url: string | null;
  link_type: string; link_value: string; active: boolean; sort_order: number;
}
interface Opt { value: string; label: string }

const PAGES: Opt[] = [
  { value: "/exchange", label: "Gold exchange page" },
  { value: "/gold-rate", label: "Gold rate page" },
  { value: "/collections", label: "All collections" },
  { value: "/shop", label: "All jewellery" },
];

export default function BannersAdmin() {
  const [rows, setRows] = useState<Banner[]>([]);
  const [cols, setCols] = useState<Opt[]>([]);
  const [types, setTypes] = useState<Opt[]>([]);
  const [secs, setSecs] = useState<Opt[]>([]);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const sb = supabase();
    const [b, c, t, s] = await Promise.all([
      sb.from("banners").select("*").order("sort_order"),
      sb.from("collections").select("slug, name").order("sort_order"),
      sb.from("jewelry_types").select("slug, name, sections(name)").order("sort_order"),
      sb.from("sections").select("slug, name").order("sort_order"),
    ]);
    if (b.error) return setError(friendlyError(b.error.message));
    setRows((b.data ?? []) as Banner[]);
    setCols((c.data ?? []).map((x: any) => ({ value: x.slug, label: x.name })));
    setTypes((t.data ?? []).map((x: any) => ({ value: x.slug, label: `${x.name} (${(Array.isArray(x.sections) ? x.sections[0] : x.sections)?.name ?? ""})` })));
    setSecs((s.data ?? []).map((x: any) => ({ value: x.slug, label: x.name })));
  }, []);
  useEffect(() => { load(); }, [load]);

  const save = async (id: string, patch: Partial<Banner>) => {
    setRows((r) => r.map((x) => (x.id === id ? { ...x, ...patch } : x)));
    const { error } = await supabase().from("banners").update(patch).eq("id", id);
    if (error) return setError(friendlyError(error.message));
    setError("");
    toast.success("Banner saved.");
    revalidateSite();
  };
  const add = async () => {
    const { error } = await supabase().from("banners").insert({ title: "New banner", link_type: "page", link_value: "/shop", sort_order: rows.length + 1 });
    if (error) return setError(friendlyError(error.message));
    load();
  };
  const del = async (b: Banner) => {
    if (!confirm("Delete this banner?")) return;
    await supabase().from("banners").delete().eq("id", b.id);
    toast.success("Banner deleted."); revalidateSite(); load();
  };
  const move = async (i: number, d: -1 | 1) => {
    const a = rows[i], b = rows[i + d];
    if (!b) return;
    await Promise.all([save(a.id, { sort_order: b.sort_order }), save(b.id, { sort_order: a.sort_order })]);
    load();
  };

  const options = (t: string): Opt[] => (t === "collection" ? cols : t === "type" ? types : t === "section" ? secs : t === "page" ? PAGES : []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl font-bold text-maroon">Home banners</h1>
          <p className="mt-1 text-sm text-muted">Full-width slides at the top of the home page. Upload a wide image (1920 × 720) and a phone image (1200 × 900), then choose where a tap on the banner goes.</p>
        </div>
        <button className="btn" onClick={add}>Add banner</button>
      </div>
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}

      {rows.map((b, i) => (
        <section key={b.id} className="rounded-3xl border border-line bg-white p-5">
          <div className="grid gap-4 md:grid-cols-[2fr_1fr]">
            <ImageField label="Laptop image" value={b.image_url} folder="banners" maxSide={2000} aspect="aspect-[8/3]"
              onChange={(u) => save(b.id, { image_url: u })} />
            <ImageField label="Phone image (optional)" value={b.mobile_image_url} folder="banners" maxSide={1200} aspect="aspect-[4/3]"
              onChange={(u) => save(b.id, { mobile_image_url: u })} />
          </div>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            <label className="text-sm">Headline (optional)
              <input className="field mt-1" defaultValue={b.title ?? ""} onBlur={(e) => e.target.value !== (b.title ?? "") && save(b.id, { title: e.target.value })} />
            </label>
            <label className="text-sm">Small text (optional)
              <input className="field mt-1" defaultValue={b.subtitle ?? ""} onBlur={(e) => e.target.value !== (b.subtitle ?? "") && save(b.id, { subtitle: e.target.value })} />
            </label>
            <label className="text-sm">Button text (optional)
              <input className="field mt-1" defaultValue={b.cta_label ?? ""} placeholder="Explore now" onBlur={(e) => e.target.value !== (b.cta_label ?? "") && save(b.id, { cta_label: e.target.value })} />
            </label>
            <label className="text-sm">When tapped, open
              <select className="field mt-1" value={b.link_type}
                onChange={(e) => { const t = e.target.value; save(b.id, { link_type: t, link_value: options(t)[0]?.value ?? "" }); }}>
                <option value="collection">A collection</option>
                <option value="type">A jewellery type (e.g. all earrings)</option>
                <option value="section">A section (Women / Men)</option>
                <option value="page">A page (exchange, gold rate…)</option>
                <option value="url">Any web address</option>
              </select>
            </label>
            {b.link_type === "url" ? (
              <label className="text-sm md:col-span-2">Web address
                <input className="field mt-1" defaultValue={b.link_value} placeholder="https://…" onBlur={(e) => save(b.id, { link_value: e.target.value })} />
              </label>
            ) : (
              <label className="text-sm md:col-span-2">Which one
                <select className="field mt-1" value={b.link_value} onChange={(e) => save(b.id, { link_value: e.target.value })}>
                  {options(b.link_type).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  {!options(b.link_type).some((o) => o.value === b.link_value) && <option value={b.link_value}>{b.link_value || "Choose…"}</option>}
                </select>
              </label>
            )}
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={b.active} onChange={(e) => save(b.id, { active: e.target.checked })} /> Show on the home page
            </label>
            <div className="flex gap-2">
              <button className="btn-ghost" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp size={16} /></button>
              <button className="btn-ghost" aria-label="Move down" disabled={i === rows.length - 1} onClick={() => move(i, 1)}><ArrowDown size={16} /></button>
              <button className="btn-ghost text-red-700" aria-label="Delete banner" onClick={() => del(b)}><Trash2 size={16} /></button>
            </div>
          </div>
        </section>
      ))}
      {!rows.length && !error && <p className="text-sm text-muted">No banners yet. Until you add one, the home page shows built-in sample banners.</p>}
    </div>
  );
}
