"use client";
import { supabase } from "./supabase";

export const pushSupported = () =>
  typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

const b64ToBytes = (b64: string) => {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
};

async function token(): Promise<string | undefined> {
  const { data } = await supabase().auth.getSession();
  return data.session?.access_token;
}

export async function currentSubscription(): Promise<PushSubscription | null> {
  if (!pushSupported()) return null;
  const reg = await navigator.serviceWorker.getRegistration("/sw.js");
  return reg ? reg.pushManager.getSubscription() : null;
}

/** Asks permission, subscribes this device, and tells the server which topics it wants. */
export async function enablePush(topics: string[]): Promise<{ ok: boolean; message: string }> {
  const key = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  if (!pushSupported()) return { ok: false, message: "This browser does not support notifications. On iPhone, add Shubh to your Home Screen first." };
  if (!key) return { ok: false, message: "Notifications are not set up on this site yet." };
  const perm = await Notification.requestPermission();
  if (perm !== "granted") return { ok: false, message: "Notifications are blocked. Allow them in your browser's site settings, then try again." };
  const reg = await navigator.serviceWorker.register("/sw.js");
  await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(key) }));
  const t = await token();
  const res = await fetch("/api/push/subscribe", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(t ? { Authorization: `Bearer ${t}` } : {}) },
    body: JSON.stringify({ subscription: sub.toJSON(), topics }),
  });
  return res.ok ? { ok: true, message: "Notifications are on for this device." } : { ok: false, message: "Could not save your choice. Please try again." };
}

/** If this device already allowed notifications as a guest and the customer then signs in, attach it to their account. */
export async function linkPushToAccount(): Promise<void> {
  try {
    const sub = await currentSubscription();
    const t = await token();
    if (!sub || !t) return;
    await fetch("/api/push/subscribe", {
      method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${t}` },
      body: JSON.stringify({ subscription: sub.toJSON(), link: true }),
    });
  } catch { /* best effort */ }
}

export async function disablePush(): Promise<void> {
  const sub = await currentSubscription();
  if (!sub) return;
  await fetch("/api/push/subscribe", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ endpoint: sub.endpoint }) });
  await sub.unsubscribe();
}
