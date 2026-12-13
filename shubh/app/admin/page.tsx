"use client";
import { useEffect, useState } from "react";
import { announce } from "@/lib/announce";
import { revalidateSite, todayISO } from "@/lib/admin";
import { inr } from "@/lib/pricing";
import { supabase } from "@/lib/supabase";
import { toast } from "@/lib/toast";
import { KARATS, type Karat } from "@/lib/types";

type Row = { rate_date: string; karat: number; rate_per_gram: number };
const empty = { 24: "", 22: "", 20: "", 18: "" } as Record<Karat, string>;

export default function GoldRatePage() {
  const [rates, setRates] = useState<Record<Karat, string>>(empty);
  const [date, setDate] = useState(todayISO());
  const [history, setHistory] = useState<Row[]>([]);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [notify, setNotify] = useState(true);

  const load = async () => {
    const { data } = await supabase()
      .from("gold_rates").select("rate_date, karat, rate_per_gram")
      .order("rate_date", { ascending: false }).limit(60);
    const rows = (data ?? []) as Row[];
    setHistory(rows);
    // Prefill with the most recent rate of each karat
    const next = { ...empty };
    for (const k of KARATS) {
      const r = rows.find((x) => x.karat === k);
      if (r) next[k] = String(Number(r.rate_per_gram));
    }
    setRates(next);
  };
  useEffect(() => { load(); }, []);

  // Optional helper: derive the other karats from 24K by purity (k / 24)
  const deriveFrom24 = () => {
    const base = Number(rates[24]);
    if (!(base > 0)) return setMsg({ ok: false, text: "Enter the 24K rate first." });
    const next = { ...rates };
    for (const k of [22, 20, 18] as Karat[]) next[k] = String(Math.round((base * k) / 24));
    setRates(next);
    setMsg({ ok: true, text: "Filled from 24K by purity. Adjust to your market rate if needed." });
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = KARATS.map((k) => ({ rate_date: date, karat: k, rate_per_gram: Number(rates[k]) }));
    if (payload.some((p) => !(p.rate_per_gram > 0))) return setMsg({ ok: false, text: "Enter a rate above 0 for every karat." });
    setBusy(true); setMsg(null);
    const { error } = await supabase().from("gold_rates").upsert(payload, { onConflict: "rate_date,karat" });
    if (error) { setMsg({ ok: false, text: error.message }); toast.error(error.message); }
    else {
      await revalidateSite();
      let text = `Saved rates for ${date}. Every product price is updated.`;
      if (notify) { // sent even when the rate is unchanged: customers get a "steady today" message
        const r = await announce("gold_rate");
        text += ` ${r.message}`;
      }
      setMsg({ ok: true, text });
      toast.success(text);
      load();
    }
    setBusy(false);
  };

  const dates = [...new Set(history.map((h) => h.rate_date))].slice(0, 10);

  return (
    <div className="grid gap-10 md:grid-cols-[1fr_1.1fr]">
      <form onSubmit={save} className="space-y-4 rounded-3xl border border-line bg-white p-6">
        <h1 className="font-serif text-3xl font-bold text-maroon">Today&apos;s gold rate</h1>
        <p className="text-sm text-muted">Price per gram. Saving updates the price of every product.</p>
        <label className="block text-sm font-medium">Date
          <input type="date" className="field mt-1" value={date} onChange={(e) => setDate(e.target.value)} required />
        </label>
        <div className="grid grid-cols-2 gap-3">
          {KARATS.map((k) => (
            <label key={k} className="block text-sm font-medium">{k}K (₹/g)
              <input
                type="number" min="1" step="0.01" inputMode="decimal" className="field mt-1 tabular-nums"
                value={rates[k]} onChange={(e) => setRates({ ...rates, [k]: e.target.value })} required
              />
            </label>
          ))}
        </div>
        <button type="button" className="btn-ghost" onClick={deriveFrom24}>Fill 22K / 20K / 18K from 24K</button>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} />
          Notify customers who follow gold-rate updates (also when the rate is unchanged)
        </label>
        {msg && <p role="status" className={`text-sm ${msg.ok ? "text-green-800" : "text-red-700"}`}>{msg.text}</p>}
        <button className="btn w-full" disabled={busy}>{busy ? "Saving…" : "Update gold rates"}</button>
        <button
          type="button" className="btn-ghost w-full" disabled={busy}
          onClick={async () => {
            setBusy(true);
            const r = await announce("gold_rate");
            setBusy(false);
            setMsg({ ok: r.ok, text: r.message });
            (r.ok ? toast.success : toast.error)(r.message);
          }}
        >
          Send today&apos;s rate alert now (without saving)
        </button>
      </form>

      <section>
        <h2 className="mb-3 font-serif text-2xl font-semibold">Recent rates</h2>
        <div className="overflow-x-auto rounded-2xl border border-line bg-white">
          <table className="w-full text-sm tabular-nums">
            <thead className="bg-cream text-left text-xs uppercase tracking-wider text-muted">
              <tr><th className="p-3">Date</th>{KARATS.map((k) => <th key={k} className="p-3">{k}K</th>)}</tr>
            </thead>
            <tbody>
              {dates.map((d) => (
                <tr key={d} className="border-t border-line">
                  <td className="p-3">{d}</td>
                  {KARATS.map((k) => {
                    const r = history.find((h) => h.rate_date === d && h.karat === k);
                    return <td key={k} className="p-3">{r ? inr(Number(r.rate_per_gram)) : "–"}</td>;
                  })}
                </tr>
              ))}
              {!dates.length && <tr><td colSpan={5} className="p-6 text-center text-muted">No rates yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}