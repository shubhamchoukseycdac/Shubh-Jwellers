"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ImagePlus, Plus, Star, Trash2 } from "lucide-react";
import { BUCKET, compressImage, revalidateSite, slugify, storagePathFromUrl } from "@/lib/admin";
import { calculatePrice, inr } from "@/lib/pricing";
import { announce } from "@/lib/announce";
import { supabase } from "@/lib/supabase";
import { toast } from "@/lib/toast";
import { KARATS, type ChargeKind } from "@/lib/types";

interface Opt { id: string; name: string; section_id?: string }
interface Img { id: string; url: string; sort_order: number }
interface Extra { kind: ChargeKind; label: string; note: string; amount: string }

const KIND_LABEL: Record<ChargeKind, string> = { diamond: "Diamond work", stone: "Stone charges", work: "Additional work", other: "Other charge" };

const MAX_MB = 5;

export default function ProductForm({ id }: { id?: string }) {
  const router = useRouter();
  const [sections, setSections] = useState<Opt[]>([]);
  const [types, setTypes] = useState<Opt[]>([]);
  const [rates, setRates] = useState<Record<number, number>>({});
  const [images, setImages] = useState<Img[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [extras, setExtras] = useState<Extra[]>([]);
  const [notify, setNotify] = useState(true);
  const [slugTouched, setSlugTouched] = useState(Boolean(id));
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [f, setF] = useState({
    name: "", slug: "", description: "", section_id: "", type_id: "",
    karat: "22", weight_g: "", making_charge_pct: "10",
    featured: false, in_stock: true, active: true, stock_qty: "",
  });
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((p) => ({ ...p, [k]: v }));

  useEffect(() => {
    (async () => {
      const sb = supabase();
      const [s, t, r] = await Promise.all([
        sb.from("sections").select("id, name").order("sort_order"),
        sb.from("jewelry_types").select("id, name, section_id").order("sort_order"),
        sb.from("latest_gold_rates").select("karat, rate_per_gram"),
      ]);
      setSections((s.data ?? []) as Opt[]);
      setTypes((t.data ?? []) as Opt[]);
      setRates(Object.fromEntries((r.data ?? []).map((x: any) => [x.karat, Number(x.rate_per_gram)])));
      if (id) {
        const { data: p } = await sb.from("products").select("*").eq("id", id).single();
        if (p) {
          setF({
            name: p.name, slug: p.slug, description: p.description ?? "",
            section_id: p.section_id, type_id: p.type_id, karat: String(p.karat),
            weight_g: String(p.weight_g), making_charge_pct: String(p.making_charge_pct),
            featured: p.featured, in_stock: p.in_stock, active: p.active,
            stock_qty: p.stock_qty == null ? "" : String(p.stock_qty),
          });
          const { data: im } = await sb.from("product_images").select("id, url, sort_order").eq("product_id", id).order("sort_order");
          setImages((im ?? []) as Img[]);
          const { data: ex } = await sb.from("product_charges").select("kind, label, note, amount").eq("product_id", id).order("sort_order");
          setExtras((ex ?? []).map((x: any) => ({ kind: x.kind, label: x.label, note: x.note ?? "", amount: String(x.amount) })));
        }
      }
      setLoading(false);
    })();
  }, [id]);

  const previews = useMemo(() => files.map((x) => URL.createObjectURL(x)), [files]);
  useEffect(() => () => previews.forEach(URL.revokeObjectURL), [previews]);

  const extraLines = extras.map((x) => ({ kind: x.kind, label: x.label, note: x.note, amount: Number(x.amount) || 0 }));
  const price = calculatePrice(Number(f.weight_g) || 0, rates[Number(f.karat)] || 0, Number(f.making_charge_pct) || 0, extraLines);
  const typeChoices = types.filter((t) => t.section_id === f.section_id);

  const addFiles = (list: FileList | null) => {
    if (!list) return;
    const ok: File[] = [];
    for (const file of Array.from(list)) {
      if (!file.type.startsWith("image/")) { setError(`${file.name} is not an image.`); continue; }
      if (file.size > MAX_MB * 1024 * 1024) { setError(`${file.name} is over ${MAX_MB} MB.`); continue; }
      ok.push(file);
    }
    setFiles((p) => [...p, ...ok]);
  };

  const removeImage = async (img: Img) => {
    if (!confirm("Remove this image?")) return;
    const sb = supabase();
    const { error } = await sb.from("product_images").delete().eq("id", img.id);
    if (error) return setError(error.message);
    const path = storagePathFromUrl(img.url);
    if (path) await sb.storage.from(BUCKET).remove([path]);
    setImages((p) => p.filter((x) => x.id !== img.id));
  };

  const makeMain = async (img: Img) => {
    const order = [img, ...images.filter((x) => x.id !== img.id)].map((x, i) => ({ ...x, sort_order: i }));
    const sb = supabase();
    const res = await Promise.all(order.map((x) => sb.from("product_images").update({ sort_order: x.sort_order }).eq("id", x.id)));
    const failed = res.find((r) => r.error);
    if (failed?.error) return setError(failed.error.message);
    setImages(order);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!f.section_id || !f.type_id) return setError("Choose a section and a type.");
    if (!(Number(f.weight_g) > 0)) return setError("Enter the weight in grams.");
    setBusy(true);
    const sb = supabase();
    const qty = f.stock_qty.trim() === "" ? null : Math.max(0, Math.floor(Number(f.stock_qty)));
    if (qty !== null && !Number.isFinite(qty)) { setBusy(false); return setError("Quantity must be a whole number, or leave it empty."); }
    const row = {
      name: f.name.trim(), slug: f.slug.trim(), description: f.description.trim() || null,
      section_id: f.section_id, type_id: f.type_id, karat: Number(f.karat),
      weight_g: Number(f.weight_g), making_charge_pct: Number(f.making_charge_pct) || 0,
      featured: f.featured, in_stock: f.in_stock && qty !== 0, active: f.active, stock_qty: qty,
    };

    let productId = id;
    if (id) {
      const { error } = await sb.from("products").update(row).eq("id", id);
      if (error) { setBusy(false); return setError(error.message); }
    } else {
      const { data, error } = await sb.from("products").insert(row).select("id").single();
      if (error || !data) { setBusy(false); return setError(error?.message ?? "Could not save."); }
      productId = data.id;
    }

    // Extra charges: replace the saved list with what is on screen.
    {
      const sbx = supabase();
      const del = await sbx.from("product_charges").delete().eq("product_id", productId);
      if (del.error) { setBusy(false); return setError(`Product saved, but the extra charges could not be updated: ${del.error.message}`); }
      const rows = extras.filter((x) => x.label.trim() && Number(x.amount) > 0)
        .map((x, i) => ({ product_id: productId, kind: x.kind, label: x.label.trim(), note: x.note.trim() || null, amount: Number(x.amount), sort_order: i }));
      if (rows.length) {
        const ins = await sbx.from("product_charges").insert(rows);
        if (ins.error) { setBusy(false); return setError(`Product saved, but the extra charges could not be saved: ${ins.error.message}`); }
      }
    }

    const failures: string[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = await compressImage(files[i]);
      const safe = file.name.toLowerCase().replace(/[^a-z0-9.]+/g, "-");
      const path = `${row.slug}/${Date.now()}-${i}-${safe}`;
      const up = await sb.storage.from(BUCKET).upload(path, file, { contentType: file.type });
      if (up.error) { failures.push(`${file.name}: ${up.error.message}`); continue; }
      const url = sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
      const ins = await sb.from("product_images").insert({ product_id: productId, url, sort_order: images.length + i });
      if (ins.error) failures.push(`${file.name}: ${ins.error.message}`);
    }

    await revalidateSite();
    if (!id && notify && row.active && row.in_stock) await announce("new_product", { slug: row.slug });
    setBusy(false);
    if (failures.length) {
      setFiles([]);
      setError(`Product saved, but some images failed: ${failures.join("; ")}`);
      toast.error("Product saved, but some photos did not upload.");
      if (!id) router.replace(`/admin/products/${productId}`);
      return;
    }
    toast.success(id ? `Saved "${row.name}". The change is live on the store.` : `"${row.name}" added to the store.`);
    router.push("/admin/products");
  };

  if (loading) return <p className="text-muted">Loading…</p>;

  return (
    <form onSubmit={submit} className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
      <div className="space-y-5 rounded-3xl border border-line bg-white p-6">
        <h1 className="font-serif text-3xl font-bold text-maroon">{id ? "Edit product" : "Add product"}</h1>

        <label className="block text-sm font-medium">Name
          <input className="field mt-1" required value={f.name}
            onChange={(e) => { set("name", e.target.value); if (!slugTouched) set("slug", slugify(e.target.value)); }} />
        </label>
        <label className="block text-sm font-medium">URL slug
          <input className="field mt-1" required pattern="[a-z0-9\-]+" value={f.slug}
            onChange={(e) => { setSlugTouched(true); set("slug", slugify(e.target.value)); }} />
        </label>
        <label className="block text-sm font-medium">Description
          <textarea className="field mt-1" rows={3} value={f.description} onChange={(e) => set("description", e.target.value)} />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm font-medium">Section
            <select className="field mt-1" required value={f.section_id}
              onChange={(e) => setF((p) => ({ ...p, section_id: e.target.value, type_id: "" }))}>
              <option value="">Select…</option>
              {sections.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </label>
          <label className="block text-sm font-medium">Type
            <select className="field mt-1" required value={f.type_id} onChange={(e) => set("type_id", e.target.value)} disabled={!f.section_id}>
              <option value="">Select…</option>
              {typeChoices.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </label>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <label className="block text-sm font-medium">Carat
            <select className="field mt-1" value={f.karat} onChange={(e) => set("karat", e.target.value)}>
              {KARATS.map((k) => <option key={k} value={k}>{k}K</option>)}
            </select>
          </label>
          <label className="block text-sm font-medium">Weight (g)
            <input className="field mt-1" type="number" min="0.001" step="0.001" required value={f.weight_g} onChange={(e) => set("weight_g", e.target.value)} />
          </label>
          <label className="block text-sm font-medium">Making (%)
            <input className="field mt-1" type="number" min="0" max="100" step="0.01" required value={f.making_charge_pct} onChange={(e) => set("making_charge_pct", e.target.value)} />
          </label>
        </div>

        <label className="block text-sm font-medium">Quantity in stock <span className="font-normal text-muted">(optional)</span>
          <input className="field mt-1 max-w-[12rem]" type="number" min="0" step="1" inputMode="numeric" placeholder="e.g. 5" value={f.stock_qty} onChange={(e) => set("stock_qty", e.target.value)} />
          <span className="mt-1 block text-xs font-normal text-muted">
            Enter how many you have. Each sale takes one off, and the product turns “Out of stock” by itself at 0.
            Leave empty for a one-of-a-kind piece (it goes out of stock after one sale).
          </span>
        </label>

        <div className="flex flex-wrap gap-5 text-sm">
          {([["featured", "Featured on home"], ["in_stock", "In stock"], ["active", "Visible in shop"]] as const).map(([k, label]) => (
            <label key={k} className="flex items-center gap-2">
              <input type="checkbox" checked={f[k]} onChange={(e) => set(k, e.target.checked)} /> {label}
            </label>
          ))}
        </div>

        <div className="rounded-2xl border border-line p-4">
          <p className="text-sm font-medium">Diamond &amp; additional charges <span className="font-normal text-muted">(optional)</span></p>
          <p className="mt-0.5 text-xs text-muted">Leave empty for plain gold. Each charge appears as its own line in the customer&apos;s price breakup, with your note. Amounts are in rupees, before GST.</p>
          <div className="mt-3 space-y-3">
            {extras.map((x, i) => (
              <div key={i} className="grid gap-2 rounded-xl bg-cream p-3 sm:grid-cols-[150px_1fr_130px_auto]">
                <select className="field" value={x.kind} aria-label="Type of charge"
                  onChange={(e) => setExtras((p) => p.map((y, j) => (j === i ? { ...y, kind: e.target.value as ChargeKind, label: y.label || KIND_LABEL[e.target.value as ChargeKind] } : y)))}>
                  {(Object.keys(KIND_LABEL) as ChargeKind[]).map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}
                </select>
                <input className="field" placeholder="Shown to customer, e.g. Diamond work" aria-label="Charge name" value={x.label}
                  onChange={(e) => setExtras((p) => p.map((y, j) => (j === i ? { ...y, label: e.target.value } : y)))} />
                <input className="field" type="number" min="0" step="1" placeholder="₹ amount" aria-label="Amount in rupees" value={x.amount}
                  onChange={(e) => setExtras((p) => p.map((y, j) => (j === i ? { ...y, amount: e.target.value } : y)))} />
                <button type="button" aria-label="Remove charge" className="justify-self-end text-red-700" onClick={() => setExtras((p) => p.filter((_, j) => j !== i))}><Trash2 size={16} /></button>
                <input className="field sm:col-span-4" placeholder="Reason / details, e.g. 0.25 ct round diamond, VS1, F colour" aria-label="Reason or details" value={x.note}
                  onChange={(e) => setExtras((p) => p.map((y, j) => (j === i ? { ...y, note: e.target.value } : y)))} />
              </div>
            ))}
          </div>
          <button type="button" className="btn-ghost mt-3 inline-flex items-center gap-1.5" onClick={() => setExtras((p) => [...p, { kind: "diamond", label: "Diamond work", note: "", amount: "" }])}>
            <Plus size={15} /> Add a charge
          </button>
        </div>

        {!id && (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} /> Tell customers about this new piece (push / WhatsApp)
          </label>
        )}

        <div>
          <p className="mb-2 text-sm font-medium">Photos <span className="font-normal text-muted">(JPG/PNG/WebP, up to {MAX_MB} MB each; the first is the main photo)</span></p>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
            {images.map((img, i) => (
              <div key={img.id} className="group relative aspect-square overflow-hidden rounded-xl border border-line">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img.url} alt="" className="h-full w-full object-cover" />
                {i === 0 && <span className="absolute left-1 top-1 rounded bg-maroon px-1.5 py-0.5 text-[10px] text-gold-light">Main</span>}
                <div className="absolute inset-x-0 bottom-0 flex justify-between bg-black/55 p-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100">
                  {i !== 0 ? <button type="button" aria-label="Make main photo" onClick={() => makeMain(img)} className="p-1 text-white"><Star size={16} /></button> : <span />}
                  <button type="button" aria-label="Remove photo" onClick={() => removeImage(img)} className="p-1 text-white"><Trash2 size={16} /></button>
                </div>
              </div>
            ))}
            {previews.map((src, i) => (
              <div key={src} className="relative aspect-square overflow-hidden rounded-xl border-2 border-dashed border-gold">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="" className="h-full w-full object-cover" />
                <span className="absolute left-1 top-1 rounded bg-gold px-1.5 py-0.5 text-[10px] text-white">New</span>
                <button type="button" aria-label="Discard" onClick={() => setFiles((p) => p.filter((_, j) => j !== i))}
                  className="absolute bottom-1 right-1 rounded bg-black/55 p-1 text-white"><Trash2 size={14} /></button>
              </div>
            ))}
            <label className="grid aspect-square cursor-pointer place-items-center rounded-xl border-2 border-dashed border-line text-center text-xs text-muted hover:border-gold">
              <span><ImagePlus className="mx-auto mb-1" /> Add photos</span>
              <input type="file" accept="image/*" multiple hidden onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
            </label>
          </div>
        </div>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-28 lg:self-start">
        <div className="rounded-3xl border border-line bg-white p-6">
          <h2 className="font-serif text-xl font-semibold">Live price</h2>
          <p className="text-xs text-muted">Using today&apos;s {f.karat}K rate: {rates[Number(f.karat)] ? inr(rates[Number(f.karat)]) + "/g" : "not set"}</p>
          <dl className="mt-3 space-y-1.5 text-sm tabular-nums">
            <Line k="Gold value" v={inr(price.goldValue)} />
            <Line k={`Making (${f.making_charge_pct || 0}%)`} v={inr(price.makingCharge)} />
            {price.extras.map((x, i) => <Line key={i} k={x.label} v={inr(x.amount)} />)}
            <Line k="GST (3%)" v={inr(price.gst)} />
            <div className="flex justify-between border-t border-line pt-2 font-semibold text-maroon">
              <dt>Total</dt><dd className="text-lg">{inr(price.total)}</dd>
            </div>
          </dl>
        </div>
        {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        <button className="btn w-full" disabled={busy}>{busy ? "Saving…" : id ? "Save changes" : "Add product"}</button>
        <Link href="/admin/products" className="block text-center text-sm text-muted underline">Cancel</Link>
      </aside>
    </form>
  );
}

const Line = ({ k, v }: { k: string; v: string }) => (
  <div className="flex justify-between"><dt className="text-muted">{k}</dt><dd>{v}</dd></div>
);
