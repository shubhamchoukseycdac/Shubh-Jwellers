import { supabase } from "./supabase";

/** Make the storefront show changes now instead of waiting for the 10-minute cache. */
export async function revalidateSite() {
  try {
    const { data } = await supabase().auth.getSession();
    const token = data.session?.access_token;
    if (!token) return;
    await fetch("/api/revalidate", { method: "POST", headers: { Authorization: `Bearer ${token}` } });
  } catch {
    /* non-fatal: the site refreshes on its own within 10 minutes */
  }
}

export const slugify = (s: string) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

export const todayISO = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD, local time

export const BUCKET = "jewelry";

/** Storage object path from a public URL, so removed images are deleted from the bucket too. */
export const storagePathFromUrl = (url: string) => {
  const marker = `/object/public/${BUCKET}/`;
  const i = url.indexOf(marker);
  return i === -1 ? null : decodeURIComponent(url.slice(i + marker.length));
};

/**
 * Shrinks a photo before upload (long side <= maxSide, WebP). A 4 MB phone photo becomes ~150 KB,
 * which is the single biggest speed-up for the storefront. Falls back to the original on any problem.
 */
export async function compressImage(file: File, maxSide = 1600, quality = 0.82): Promise<File> {
  if (!file.type.startsWith("image/") || file.type === "image/svg+xml" || file.type === "image/gif") return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
    const w = Math.round(bmp.width * scale);
    const h = Math.round(bmp.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, w, h);
    const blob: Blob | null = await new Promise((res) => canvas.toBlob(res, "image/webp", quality));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".webp", { type: "image/webp" });
  } catch {
    return file;
  }
}

/** Compress + upload one image to the public "jewelry" bucket. Returns its public URL. */
export async function uploadImage(file: File, folder: string, maxSide = 1600): Promise<string> {
  const f = await compressImage(file, maxSide);
  const safe = f.name.toLowerCase().replace(/[^a-z0-9.]+/g, "-");
  const path = `${folder}/${Date.now()}-${safe}`;
  const sb = supabase();
  const up = await sb.storage.from(BUCKET).upload(path, f, { contentType: f.type, cacheControl: "31536000" });
  if (up.error) throw new Error(up.error.message);
  return sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

/** Removes an uploaded image from storage (ignores URLs that are not ours). */
export async function deleteImage(url?: string | null) {
  const path = url ? storagePathFromUrl(url) : null;
  if (path) await supabase().storage.from(BUCKET).remove([path]);
}
