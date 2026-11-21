"use client";
import { useCallback, useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { revalidateSite, slugify } from "@/lib/admin";
import { supabase } from "@/lib/supabase";

interface Sec { id: string; name: string; slug: string }
interface Typ { id: string; name: string; slug: string; section_id: string }

export default function CategoriesAdmin() {
  const [sections, setSections] = useState<Sec[]>([]);
  const [types, setTypes] = useState<Typ[]>([]);
  const [newSection, setNewSection] = useState("");
  const [newType, setNewType] = useState<Record<string, string>>({});
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const sb = supabase();
    const [s, t] = await Promise.all([
      sb.from("sections").select("id, name, slug").order("sort_order"),
      sb.from("jewelry_types").select("id, name, slug, section_id").order("sort_order"),
    ]);
    setSections((s.data ?? []) as Sec[]);
    setTypes((t.data ?? []) as Typ[]);
  }, []);
  useEffect(() => { load(); }, [load]);

  const done = async (err: { message: string } | null) => {
    if (err) return setError(err.message.includes("violates foreign key") ? "This is used by products. Move or delete those products first." : err.message);
    setError("");
    await revalidateSite();
    load();
  };

  const addSection = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = newSection.trim();
    if (!name) return;
    const { error } = await supabase().from("sections").insert({ name, slug: slugify(name), sort_order: sections.length + 1 });
    if (!error) setNewSection("");
    done(error);
  };

  const addType = async (e: React.FormEvent, sec: Sec) => {
    e.preventDefault();
    const name = (newType[sec.id] ?? "").trim();
    if (!name) return;
    // slug must be unique across all sections, so include the section for clarity
    const slug = types.some((t) => t.slug === slugify(name)) ? `${sec.slug}-${slugify(name)}` : slugify(name);
    const count = types.filter((t) => t.section_id === sec.id).length;
    const { error } = await supabase().from("jewelry_types").insert({ name, slug, section_id: sec.id, sort_order: count + 1 });
    if (!error) setNewType((p) => ({ ...p, [sec.id]: "" }));
    done(error);
  };

  const del = async (table: "sections" | "jewelry_types", id: string, label: string) => {
    if (!confirm(`Delete "${label}"?`)) return;
    const { error } = await supabase().from(table).delete().eq("id", id);
    done(error);
  };

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl font-bold text-maroon">Sections &amp; jewellery types</h1>
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}

      <div className="grid gap-5 md:grid-cols-2">
        {sections.map((s) => (
          <section key={s.id} className="rounded-3xl border border-line bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl font-semibold">{s.name}</h2>
              <button aria-label={`Delete ${s.name}`} onClick={() => del("sections", s.id, s.name)} className="text-red-700"><Trash2 size={18} /></button>
            </div>
            <ul className="mt-3 divide-y divide-line text-sm">
              {types.filter((t) => t.section_id === s.id).map((t) => (
                <li key={t.id} className="flex items-center justify-between py-2">
                  {t.name}
                  <button aria-label={`Delete ${t.name}`} onClick={() => del("jewelry_types", t.id, t.name)} className="text-muted hover:text-red-700"><Trash2 size={15} /></button>
                </li>
              ))}
            </ul>
            <form onSubmit={(e) => addType(e, s)} className="mt-3 flex gap-2">
              <input className="field" placeholder="New type, e.g. Anklets" value={newType[s.id] ?? ""} onChange={(e) => setNewType((p) => ({ ...p, [s.id]: e.target.value }))} />
              <button className="btn-ghost">Add</button>
            </form>
          </section>
        ))}
      </div>

      <form onSubmit={addSection} className="flex max-w-md gap-2">
        <input className="field" placeholder="New section, e.g. Kids" value={newSection} onChange={(e) => setNewSection(e.target.value)} />
        <button className="btn">Add section</button>
      </form>
    </div>
  );
}
