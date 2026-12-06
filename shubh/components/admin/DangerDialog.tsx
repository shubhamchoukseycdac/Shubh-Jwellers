"use client";
import { useEffect, useState } from "react";
import { AlertTriangle, X } from "lucide-react";

/**
 * Big warning popup for destructive actions. The delete button stays disabled until the admin
 * types the exact name, so a stray click can never remove a category.
 */
export default function DangerDialog({
  open, title, children, confirmWord, confirmLabel = "Delete permanently", busy, blocked, onCancel, onConfirm,
}: {
  open: boolean; title: string; children: React.ReactNode; confirmWord: string; confirmLabel?: string;
  busy?: boolean; blocked?: boolean; onCancel: () => void; onConfirm: () => void;
}) {
  const [typed, setTyped] = useState("");
  useEffect(() => { if (open) setTyped(""); }, [open]);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && onCancel();
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [open, onCancel]);
  if (!open) return null;
  const ok = !blocked && typed.trim().toLowerCase() === confirmWord.trim().toLowerCase();
  return (
    <div className="fixed inset-0 z-[110] grid place-items-center p-4" role="alertdialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px]" onClick={onCancel} />
      <div className="pop-in relative w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="flex items-center gap-3 bg-red-700 px-6 py-4 text-white">
          <AlertTriangle size={26} />
          <h2 className="font-serif text-2xl font-bold">{title}</h2>
          <button aria-label="Close" onClick={onCancel} className="ml-auto rounded-full p-1 hover:bg-white/15"><X size={20} /></button>
        </div>
        <div className="space-y-4 p-6 text-sm leading-relaxed">
          {children}
          {!blocked && (
            <label className="block font-medium">
              To confirm, type <span className="rounded bg-red-50 px-1.5 py-0.5 font-bold text-red-800">{confirmWord}</span> below
              <input className="field mt-2" value={typed} onChange={(e) => setTyped(e.target.value)} autoFocus autoComplete="off" />
            </label>
          )}
          <div className="flex flex-wrap justify-end gap-3 pt-1">
            <button type="button" className="btn-ghost" onClick={onCancel}>{blocked ? "Close" : "Keep it"}</button>
            {!blocked && (
              <button type="button" disabled={!ok || busy} onClick={onConfirm}
                className="rounded-full bg-red-700 px-6 py-2.5 text-sm font-semibold text-white transition enabled:hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-40">
                {busy ? "Deleting…" : confirmLabel}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
