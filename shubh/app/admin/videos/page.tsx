"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Film, Trash2, Upload } from "lucide-react";
import { BUCKET, deleteImage, revalidateSite, storagePathFromUrl } from "@/lib/admin";
import { friendlyError, supabase } from "@/lib/supabase";
import { toast } from "@/lib/toast";
import DangerDialog from "@/components/admin/DangerDialog";
import ImageField from "@/components/admin/ImageField";

interface Vid { id: string; title: string; customer_name: string | null; video_url: string; poster_url: string | null; active: boolean; sort_order: number }
const MAX_MB = 40;

export default function VideosAdmin() {
  const [rows, setRows] = useState<Vid[] | null>(null);
  const [title, setTitle] = useState("");
  const [who, setWho] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [doomed, setDoomed] = useState<Vid | null>(null);
  const picker = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    const { data, error } = await supabase().from("testimonial_videos").select("*").order("sort_order");
    if (error) { toast.error(/testimonial_videos/.test(error.message) ? "Run supabase/enhancements3.sql in Supabase first, then reload." : friendlyError(error.message)); return setRows([]); }
    setRows((data ?? []) as Vid[]);
  }, []);
  useEffect(() => { load(); }, [load]);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return toast.error("Give the video a short title, for example “My wedding necklace”.");
    if (!file && !link.trim()) return toast.error("Choose a video file, or paste a direct video link.");
    if (file && file.size > MAX_MB * 1024 * 1024) return toast.error(`That video is over ${MAX_MB} MB. Trim it to under 30 seconds or compress it first.`);
    setBusy(true);
    try {
      let url = link.trim();
      if (file) {
        const sb = supabase();
        const safe = file.name.toLowerCase().replace(/[^a-z0-9.]+/g, "-");
        const path = `videos/${Date.now()}-${safe}`;
        const up = await sb.storage.from(BUCKET).upload(path, file, { contentType: file.type || "video/mp4", cacheControl: "31536000" });
        if (up.error) throw new Error(up.error.message);
        url = sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
      }
      const { error } = await supabase().from("testimonial_videos").insert({
        title: title.trim(), customer_name: who.trim() || null, video_url: url, sort_order: (rows?.length ?? 0) + 1,
      });
      if (error) throw new Error(error.message);
      setTitle(""); setWho(""); setFile(null); setLink("");
      if (picker.current) picker.current.value = "";
      toast.success(`Video "${title.trim()}" added. It now shows at the bottom of the home page.`);
      revalidateSite(); load();
    } catch (err: any) {
      toast.error(err.message || "Upload failed.");
    }
    setBusy(false);
  };

  const patch = async (id: string, p: Partial<Vid>, msg = "Saved.") => {
    setRows((r) => (r ?? []).map((x) => (x.id === id ? { ...x, ...p } : x)));
    const { error } = await supabase().from("testimonial_videos").update(p).eq("id", id);
    if (error) return toast.error(friendlyError(error.message));
    toast.success(msg); revalidateSite();
  };

  const move = async (i: number, d: -1 | 1) => {
    const a = rows![i], b = rows![i + d];
    if (!b) return;
    await Promise.all([
      supabase().from("testimonial_videos").update({ sort_order: b.sort_order }).eq("id", a.id),
      supabase().from("testimonial_videos").update({ sort_order: a.sort_order }).eq("id", b.id),
    ]);
    revalidateSite(); load();
  };

  const remove = async () => {
    if (!doomed) return;
    const { error } = await supabase().from("testimonial_videos").delete().eq("id", doomed.id);
    if (error) return toast.error(error.message);
    const path = storagePathFromUrl(doomed.video_url);
    if (path) await supabase().storage.from(BUCKET).remove([path]);
    await deleteImage(doomed.poster_url);
    toast.success("Video deleted.");
    setDoomed(null); revalidateSite(); load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold text-maroon">Customer videos</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted">Short feedback videos from happy customers. They show in a “Customers speak” row at the bottom of the home page. Vertical phone videos under 30 seconds (up to {MAX_MB} MB) work best. Get the customer’s permission before you publish.</p>
      </div>

      <form onSubmit={add} className="space-y-3 rounded-3xl border border-line bg-white p-5">
        <h2 className="font-serif text-xl font-semibold">Add a video</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm font-medium">Title
            <input className="field mt-1" placeholder="e.g. Loved my wedding necklace" value={title} onChange={(e) => setTitle(e.target.value)} />
          </label>
          <label className="block text-sm font-medium">Customer name <span className="font-normal text-muted">(optional)</span>
            <input className="field mt-1" placeholder="e.g. Priya S., Indore" value={who} onChange={(e) => setWho(e.target.value)} />
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className="btn-ghost inline-flex items-center gap-2" onClick={() => picker.current?.click()}><Upload size={15} /> {file ? "Change video" : "Choose video file"}</button>
          <input ref={picker} type="file" accept="video/mp4,video/webm,video/quicktime" hidden onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          {file && <span className="text-sm text-muted">{file.name} · {(file.size / 1048576).toFixed(1)} MB</span>}
        </div>
        <label className="block text-sm font-medium">…or paste a direct video link <span className="font-normal text-muted">(a link ending in .mp4)</span>
          <input className="field mt-1" placeholder="https://…/video.mp4" value={link} onChange={(e) => setLink(e.target.value)} disabled={!!file} />
        </label>
        <button className="btn" disabled={busy}>{busy ? "Uploading… please wait" : "Add video"}</button>
      </form>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {rows === null && <p className="text-muted">Loading…</p>}
        {rows && !rows.length && <p className="col-span-full rounded-2xl border border-dashed border-line p-10 text-center text-muted"><Film className="mx-auto mb-2" /> No videos yet. Add your first one above.</p>}
        {(rows ?? []).map((v, i) => (
          <section key={v.id} className={`rounded-3xl border border-line bg-white p-3 ${v.active ? "" : "opacity-60"}`}>
            <video src={`${v.video_url}#t=0.2`} controls preload="metadata" playsInline className="aspect-[9/16] w-full rounded-2xl bg-black object-cover" />
            <div className="mt-3 space-y-2 px-1">
              <input className="field" defaultValue={v.title} aria-label="Title" onBlur={(e) => e.target.value.trim() && e.target.value !== v.title && patch(v.id, { title: e.target.value.trim() }, "Title saved.")} />
              <input className="field" defaultValue={v.customer_name ?? ""} placeholder="Customer name" aria-label="Customer name" onBlur={(e) => e.target.value !== (v.customer_name ?? "") && patch(v.id, { customer_name: e.target.value.trim() || null }, "Name saved.")} />
              <ImageField label="Cover photo (optional)" value={v.poster_url} folder="videos" maxSide={800} aspect="aspect-video" onChange={(u) => patch(v.id, { poster_url: u }, "Cover photo saved.")} />
              <div className="flex items-center justify-between pt-1 text-sm">
                <label className="flex items-center gap-2"><input type="checkbox" checked={v.active} onChange={(e) => patch(v.id, { active: e.target.checked }, e.target.checked ? "Video is live." : "Video hidden.")} /> Show on home page</label>
                <span className="flex items-center gap-1">
                  <button aria-label="Move earlier" disabled={i === 0} onClick={() => move(i, -1)} className="rounded p-1.5 hover:bg-cream disabled:opacity-30"><ArrowUp size={16} /></button>
                  <button aria-label="Move later" disabled={i === rows!.length - 1} onClick={() => move(i, 1)} className="rounded p-1.5 hover:bg-cream disabled:opacity-30"><ArrowDown size={16} /></button>
                  <button aria-label="Delete video" onClick={() => setDoomed(v)} className="rounded p-1.5 text-red-700 hover:bg-red-50"><Trash2 size={16} /></button>
                </span>
              </div>
            </div>
          </section>
        ))}
      </div>

      <DangerDialog open={!!doomed} title={`Delete "${doomed?.title}"?`} confirmWord="DELETE" confirmLabel="Delete video" onCancel={() => setDoomed(null)} onConfirm={remove}>
        <p>The video file will be removed from storage and from the home page. This cannot be undone.</p>
      </DangerDialog>
    </div>
  );
}
