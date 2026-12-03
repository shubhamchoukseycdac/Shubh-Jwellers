import { revalidatePath } from "next/cache";
import { createClient } from "@supabase/supabase-js";

// Called by the admin screens after a save. Only a signed-in admin may trigger it.
export async function POST(req: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!url || !key || !token) return Response.json({ error: "unauthorized" }, { status: 401 });

  const sb = createClient(url, key, { global: { headers: { Authorization: `Bearer ${token}` } } });
  const { data: u } = await sb.auth.getUser(token);
  if (!u.user) return Response.json({ error: "unauthorized" }, { status: 401 });

  const { data: admin } = await sb.from("admins").select("user_id").eq("user_id", u.user.id).maybeSingle();
  if (!admin) return Response.json({ error: "forbidden" }, { status: 403 });

  revalidatePath("/", "layout");
  return Response.json({ ok: true });
}
