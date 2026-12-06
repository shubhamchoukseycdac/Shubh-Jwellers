"use client";
import { useSyncExternalStore } from "react";

export interface ToastItem { id: number; kind: "success" | "error"; text: string }

let items: ToastItem[] = [];
let n = 0;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

const push = (kind: ToastItem["kind"], text: string) => {
  const id = ++n;
  items = [...items, { id, kind, text }].slice(-4);
  emit();
  setTimeout(() => dismiss(id), kind === "error" ? 7000 : 3800);
};
export const dismiss = (id: number) => { items = items.filter((t) => t.id !== id); emit(); };

export const toast = {
  success: (text: string) => push("success", text),
  error: (text: string) => push("error", text),
};

export const useToasts = () =>
  useSyncExternalStore((cb) => { subs.add(cb); return () => { subs.delete(cb); }; }, () => items, () => items);
