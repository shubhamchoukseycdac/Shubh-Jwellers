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
