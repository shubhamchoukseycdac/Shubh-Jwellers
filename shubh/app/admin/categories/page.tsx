"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Check, Layers, Package, Pencil, Trash2 } from "lucide-react";
import { revalidateSite, slugify } from "@/lib/admin";
import { supabase } from "@/lib/supabase";
import { toast } from "@/lib/toast";
import DangerDialog from "@/components/admin/DangerDialog";
import ImageField from "@/components/admin/ImageField";

interface Sec { id: string; name: string; slug: string; image_url: string | null }
interface Typ { id: string; name: string; slug: string; section_id: string; image_url: string | null }
interface Draft { name: string; image_url: string | null }
type Target = { table: "sections" | "jewelry_types"; id: string; name: string };

export default function CategoriesAdmin() {
  const [sections, setSections] = useState<Sec[]>([]);
  const [types, setTypes] = useState<Typ[]>([]);
  const [products, setProducts] = useState<{ section_id: string; type_id: string }[]>([]);
  const [newSection, setNewSection] = useState("");
  const [newType, setNewType] = useState<Record<string, string>>({});
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});   // unsaved edits, by id
  const [saving, setSaving] = useState<string | null>(null);
  const [target, setTarget] = useState<Target | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    const sb = supabase();
    const [s, t, p] = await Promise.all([
      sb.from("sections").select("id, name, slug, image_url").order("sort_order"),
      sb.from("jewelry_types").select("id, name, slug, section_id, image_url").order("sort_order"),
      sb.from("products").select("section_id, type_id"),
    ]);
    setSections((s.data ?? []) as Sec[]);
    setTypes((t.data ?? []) as Typ[]);
    setProducts((p.data ?? []) as { section_id: string; type_id: string }[]);
  }, []);
  useEffect(() => { load(); }, [load]);

  const perSection = useMemo(() => {
    const m: Record<string, number> = {};
    products.forEach((p) => { m[p.section_id] = (m[p.section_id] ?? 0) + 1; });
    return m;
  }, [products]);
  const perType = useMemo(() => {
    const m: Record<string, number> = {};
    products.forEach((p) => { m[p.type_id] = (m[p.type_id] ?? 0) + 1; });
    return m;
  }, [products]);

  const fail = (msg: string) => toast.error(msg);
  const refresh = async () => { await revalidateSite(); await load(); };

  const addSection = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = newSection.trim();
    if (!name) return fail("Type a section name first, for example Kids.");
    if (sections.some((s) => s.name.toLowerCase() === name.toLowerCase())) return fail(`"${name}" already exists.`);
    const { error } = await supabase().from("sections").insert({ name, slug: slugify(name), sort_order: sections.length + 1 });
    if (error) return fail(error.message);
    setNewSection("");
    toast.success(`Section "${name}" added. Now add jewellery types under it.`);
    refresh();
  };

  const addType = async (e: React.FormEvent, sec: Sec) => {
    e.preventDefault();
    const name = (newType[sec.id] ?? "").trim();
    if (!name) return fail(`Type a name first, for example Anklets.`);
    if (types.some((t) => t.section_id === sec.id && t.name.toLowerCase() === name.toLowerCase())) return fail(`"${name}" already exists under ${sec.name}.`);
    const slug = types.some((t) => t.slug === slugify(name)) ? `${sec.slug}-${slugify(name)}` : slugify(name);
    const count = types.filter((t) => t.section_id === sec.id).length;
    const { error } = await supabase().from("jewelry_types").insert({ name, slug, section_id: sec.id, sort_order: count + 1 });
    if (error) return fail(error.message);
    setNewType((p) => ({ ...p, [sec.id]: "" }));
    toast.success(`"${name}" added to ${sec.name}. Add a photo and press Save changes.`);
    refresh();
  };

  const edit = (id: string, base: Draft, patch: Partial<Draft>) =>
    setDrafts((d) => ({ ...d, [id]: { ...(d[id] ?? base), ...patch } }));
  const dirty = (id: string, base: Draft) => {
    const d = drafts[id];
    return !!d && (d.name.trim() !== base.name || d.image_url !== base.image_url);
  };

  const saveItem = async (table: "sections" | "jewelry_types", id: string, base: Draft) => {
    const d = drafts[id];
    if (!d) return;
    const name = d.name.trim();
    if (!name) return fail("The name can't be empty.");
    setSaving(id);
    const { error } = await supabase().from(table).update({ name, image_url: d.image_url }).eq("id", id);
    setSaving(null);
    if (error) return fail(error.message);
    setDrafts((x) => { const { [id]: _gone, ...rest } = x; return rest; });
    toast.success(`Saved "${name}". The change is live on the store.`);
    refresh();
  };

  const confirmDelete = async () => {
    if (!target) return;
    setDeleting(true);
    // Count again at the last moment so a stale screen can never remove a category with products.
    const col = target.table === "sections" ? "section_id" : "type_id";
    const { count } = await supabase().from("products").select("id", { count: "exact", head: true }).eq(col, target.id);
    if (count) { setDeleting(false); setTarget(null); await load(); return fail("This category now has products, so it was not deleted."); }
    const { error } = await supabase().from(target.table).delete().eq("id", target.id);
    setDeleting(false);
    if (error) return fail(error.message.includes("foreign key") ? "This category still has products. Move or delete them first." : error.message);
    toast.success(`"${target.name}" deleted.`);
    setTarget(null);
    refresh();
  };

  const targetCount = !target ? 0 : target.table === "sections" ? perSection[target.id] ?? 0 : perType[target.id] ?? 0;
  const targetTypes = target?.table === "sections" ? types.filter((t) => t.section_id === target.id) : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold text-maroon">Sections &amp; jewellery types</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted">
          Sections (Women, Men…) hold jewellery types (Necklaces, Rings…). Each type's photo appears on the home page under “Shop by category”.
          Change a name or photo, then press <b>Save changes</b> on that card. Square photos (900 × 900) look best.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {[[Layers, sections.length, "sections"], [Layers, types.length, "jewellery types"], [Package, products.length, "products in total"]].map(([Icon, n, label]: any) => (
          <div key={label} className="flex items-center gap-3 rounded-2xl border border-line bg-white p-4">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-cream text-gold"><Icon size={20} /></span>
            <p><span className="block font-serif text-2xl font-bold leading-none">{n}</span><span className="text-xs text-muted">{label}</span></p>
          </div>
        ))}
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {sections.map((s) => {
          const secTypes = types.filter((t) => t.section_id === s.id);
          const secBase: Draft = { name: s.name, image_url: s.image_url };
          const sd = drafts[s.id] ?? secBase;
          return (
            <section key={s.id} className="rounded-3xl border border-line bg-white p-5">
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <label className="flex items-center gap-2 text-xs text-muted"><Pencil size={12} /> Section name</label>
                  <input className="field mt-1 font-serif text-xl font-semibold" value={sd.name} onChange={(e) => edit(s.id, secBase, { name: e.target.value })} aria-label="Section name" />
                  <p className="mt-1.5 text-xs text-muted">{secTypes.length} {secTypes.length === 1 ? "type" : "types"} · {perSection[s.id] ?? 0} products</p>
                </div>
                <button aria-label={`Delete section ${s.name}`} onClick={() => setTarget({ table: "sections", id: s.id, name: s.name })}
                  className="rounded-full p-2 text-muted hover:bg-red-50 hover:text-red-700"><Trash2 size={18} /></button>
              </div>
              {dirty(s.id, secBase) && (
                <button className="btn mt-3" disabled={saving === s.id} onClick={() => saveItem("sections", s.id, secBase)}>
                  {saving === s.id ? "Saving…" : "Save changes"}
                </button>
              )}

              <ul className="mt-4 grid grid-cols-2 gap-3 text-sm">
                {secTypes.map((t) => {
                  const base: Draft = { name: t.name, image_url: t.image_url };
                  const d = drafts[t.id] ?? base;
                  const isDirty = dirty(t.id, base);
                  const n = perType[t.id] ?? 0;
                  return (
                    <li key={t.id} className={`rounded-2xl border p-2 transition ${isDirty ? "border-gold bg-gold-light/10" : "border-line"}`}>
                      <ImageField label="" value={d.image_url} folder="categories" maxSide={900} aspect="aspect-square"
                        onChange={(u) => edit(t.id, base, { image_url: u })} />
                      <input className="field mt-2" value={d.name} aria-label={`Name of ${t.name}`} onChange={(e) => edit(t.id, base, { name: e.target.value })} />
                      <div className="mt-1.5 flex items-center justify-between px-1 text-xs text-muted">
                        <span className="inline-flex items-center gap-1"><Package size={12} /> {n} {n === 1 ? "product" : "products"}</span>
                        <button aria-label={`Delete ${t.name}`} onClick={() => setTarget({ table: "jewelry_types", id: t.id, name: t.name })} className="hover:text-red-700"><Trash2 size={15} /></button>
                      </div>
                      {isDirty ? (
                        <button className="btn mt-2 w-full" disabled={saving === t.id} onClick={() => saveItem("jewelry_types", t.id, base)}>
                          {saving === t.id ? "Saving…" : "Save changes"}
                        </button>
                      ) : (
                        <p className="mt-2 flex items-center justify-center gap-1 text-xs text-green-800"><Check size={13} /> Saved</p>
                      )}
                    </li>
                  );
                })}
                {!secTypes.length && <li className="col-span-2 rounded-2xl border border-dashed border-line p-5 text-center text-muted">No types yet. Add the first one below.</li>}
              </ul>

              <form onSubmit={(e) => addType(e, s)} className="mt-4 flex gap-2">
                <input className="field" placeholder="New type, e.g. Anklets" value={newType[s.id] ?? ""} onChange={(e) => setNewType((p) => ({ ...p, [s.id]: e.target.value }))} />
                <button className="btn-ghost shrink-0">Add type</button>
              </form>
              <Link href={`/shop?section=${s.slug}`} target="_blank" className="mt-3 inline-block text-xs font-medium text-maroon underline-offset-2 hover:underline">See {s.name} on the store</Link>
            </section>
          );
        })}
      </div>

      <form onSubmit={addSection} className="flex max-w-md gap-2">
        <input className="field" placeholder="New section, e.g. Kids" value={newSection} onChange={(e) => setNewSection(e.target.value)} />
        <button className="btn shrink-0">Add section</button>
      </form>

      <DangerDialog
        open={!!target}
        title={targetCount ? "This category can't be deleted yet" : `Delete "${target?.name}"?`}
        confirmWord={target?.name ?? ""}
        confirmLabel="Yes, delete it permanently"
        blocked={targetCount > 0}
        busy={deleting}
        onCancel={() => setTarget(null)}
        onConfirm={confirmDelete}
      >
        {targetCount > 0 ? (
          <>
            <p><b>{targetCount} {targetCount === 1 ? "product is" : "products are"}</b> still inside <b>{target?.name}</b>. To protect your catalogue, a category that has products can never be deleted.</p>
            <p>First open <b>Products</b> and move those products to another category, or delete them one by one on purpose. Then come back here.</p>
          </>
        ) : (
          <>
            <p className="font-semibold text-red-800">This cannot be undone.</p>
            <p><b>{target?.name}</b> has no products, so no jewellery will be lost.
              {targetTypes.length > 0 && <> Its {targetTypes.length} jewellery {targetTypes.length === 1 ? "type" : "types"} ({targetTypes.map((t) => t.name).join(", ")}) will also be removed, along with their photos on the home page.</>}
            </p>
            <p className="text-muted">Customers' saved links to this category will stop working.</p>
          </>
        )}
      </DangerDialog>
    </div>
  );
}
