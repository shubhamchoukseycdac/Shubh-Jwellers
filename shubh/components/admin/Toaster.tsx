"use client";
import { CheckCircle2, X, XCircle } from "lucide-react";
import { dismiss, useToasts } from "@/lib/toast";

/** Success / error messages that slide in at the top right of the admin screens. */
export default function Toaster() {
  const items = useToasts();
  return (
    <div className="pointer-events-none fixed right-3 top-3 z-[120] flex w-[min(92vw,22rem)] flex-col gap-2" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} role={t.kind === "error" ? "alert" : "status"}
          className={`toast-in pointer-events-auto flex items-start gap-2.5 rounded-2xl border bg-white p-3.5 text-sm shadow-xl ${t.kind === "success" ? "border-green-200" : "border-red-200"}`}>
          {t.kind === "success" ? <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-green-700" /> : <XCircle size={20} className="mt-0.5 shrink-0 text-red-700" />}
          <p className="flex-1">{t.text}</p>
          <button aria-label="Dismiss" onClick={() => dismiss(t.id)} className="text-muted hover:text-ink"><X size={16} /></button>
        </div>
      ))}
    </div>
  );
}
