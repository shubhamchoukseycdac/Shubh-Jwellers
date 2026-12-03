"use client";
import { supabase } from "./supabase";
import type { SessionUser } from "./session";

export interface Profile {
  user_id: string;
  full_name: string; mobile: string; email: string;
  address_line1: string; address_line2: string; city: string; state: string; pincode: string;
  gender: "" | "female" | "male" | "other" | "na"; dob: string;
  interests: string[]; notify_topics: string[];
  whatsapp_opt_in: boolean; tracking_consent: boolean;
}

export const TOPICS: { key: string; label: string; hint: string }[] = [
  { key: "rates", label: "Gold rate changes", hint: "When the daily gold rate moves" },
  { key: "new", label: "New arrivals and collections", hint: "Fresh designs as soon as they are added" },
  { key: "offers", label: "Offers and festive updates", hint: "Occasional messages from our team" },
];

export const STATES = [
  "Andhra Pradesh", "Assam", "Bihar", "Chhattisgarh", "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand",
  "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Odisha", "Punjab", "Rajasthan", "Tamil Nadu", "Telangana",
  "Uttar Pradesh", "Uttarakhand", "West Bengal", "Other",
];

export const blankProfile = (u: SessionUser): Profile => ({
  user_id: u.id, full_name: String(u.meta.full_name ?? ""), mobile: String(u.meta.mobile ?? ""), email: u.email,
  address_line1: "", address_line2: "", city: "", state: "", pincode: "", gender: "", dob: "",
  interests: [], notify_topics: ["rates", "new", "offers"],
  whatsapp_opt_in: Boolean(u.meta.whatsapp_opt_in), tracking_consent: Boolean(u.meta.tracking_consent),
});

const fromRow = (r: any, u: SessionUser): Profile => ({
  ...blankProfile(u),
  full_name: r.full_name ?? "", mobile: r.mobile ?? "", email: r.email ?? u.email,
  address_line1: r.address_line1 ?? "", address_line2: r.address_line2 ?? "", city: r.city ?? "", state: r.state ?? "",
  pincode: r.pincode ?? "", gender: r.gender ?? "", dob: r.dob ?? "",
  interests: r.interests ?? [], notify_topics: r.notify_topics ?? ["rates", "new", "offers"],
  whatsapp_opt_in: Boolean(r.whatsapp_opt_in), tracking_consent: Boolean(r.tracking_consent),
});

/** Loads the profile; on the very first visit creates it from what was typed at sign-up. */
export async function loadProfile(u: SessionUser): Promise<Profile> {
  const sb = supabase();
  const { data } = await sb.from("profiles").select("*").eq("user_id", u.id).maybeSingle();
  if (data) return fromRow(data, u);
  const fresh = blankProfile(u);
  await sb.from("profiles").insert(toRow(fresh));
  return fresh;
}

const toRow = (p: Profile) => ({
  user_id: p.user_id, full_name: p.full_name.trim() || null, mobile: p.mobile.replace(/\D/g, "").slice(-10) || null,
  email: p.email || null, address_line1: p.address_line1.trim() || null, address_line2: p.address_line2.trim() || null,
  city: p.city.trim() || null, state: p.state || null, pincode: p.pincode.trim() || null,
  gender: p.gender || null, dob: p.dob || null, interests: p.interests, notify_topics: p.notify_topics,
  whatsapp_opt_in: p.whatsapp_opt_in, tracking_consent: p.tracking_consent, updated_at: new Date().toISOString(),
});

export async function saveProfile(p: Profile): Promise<string | null> {
  const { error } = await supabase().from("profiles").upsert(toRow(p), { onConflict: "user_id" });
  return error ? error.message : null;
}

export function validateProfile(p: Profile): string | null {
  if (p.mobile && !/^[6-9]\d{9}$/.test(p.mobile.replace(/\D/g, "").slice(-10))) return "Enter a valid 10-digit mobile number.";
  if (p.pincode && !/^[1-9]\d{5}$/.test(p.pincode)) return "Enter a valid 6-digit PIN code.";
  if (p.dob && new Date(p.dob) > new Date()) return "Date of birth cannot be in the future.";
  if (p.whatsapp_opt_in && !p.mobile) return "Add your mobile number to get WhatsApp updates.";
  return null;
}
