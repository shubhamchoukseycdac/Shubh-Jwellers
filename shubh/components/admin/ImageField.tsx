"use client";
import { useRef, useState } from "react";
import { Upload, X } from "lucide-react";
import { deleteImage, uploadImage } from "@/lib/admin";

/** Pick a photo, shrink it, upload it, and report the public URL. Used by every admin screen. */
export default function ImageField({
  label, value, onChange, folder, maxSide = 1600, hint, aspect = "aspect-[4/3]",
}: {
  label: string; value?: string | null; onChange: (url: string | null) => void;
  folder: string; maxSide?: number; hint?: string; aspect?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const pick = async (f?: File) => {
    if (!f) return;
    setBusy(true); setErr("");
    try {
      const url = await uploadImage(f, folder, maxSide);
      if (value) deleteImage(value);
      onChange(url);
    } catch (e: any) {
      setErr(e.message || "Upload failed");
    }
    setBusy(false);
    if (ref.current) ref.current.value = "";
  };

  return (
    <div>
      <p className="mb-1 text-sm font-medium">{label}</p>
      <div className={`relative overflow-hidden rounded-xl border border-dashed border-line bg-cream ${aspect}`}>
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="" className="h-full w-full object-cover" />
        ) : (
          <button type="button" onClick={() => ref.current?.click()}
            className="flex h-full w-full flex-col items-center justify-center gap-1 text-sm text-muted">
            <Upload size={20} /> {busy ? "Uploading…" : "Upload image"}
          </button>
        )}
        {value && (
          <div className="absolute right-2 top-2 flex gap-1">
            <button type="button" onClick={() => ref.current?.click()} className="rounded-full bg-white/90 px-3 py-1 text-xs font-medium shadow">
              {busy ? "Uploading…" : "Replace"}
            </button>
            <button type="button" aria-label="Remove image" onClick={() => { deleteImage(value); onChange(null); }}
              className="rounded-full bg-white/90 p-1.5 shadow"><X size={14} /></button>
          </div>
        )}
      </div>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
      {err && <p role="alert" className="mt-1 text-xs text-red-700">{err}</p>}
      <input ref={ref} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} />
    </div>
  );
}
