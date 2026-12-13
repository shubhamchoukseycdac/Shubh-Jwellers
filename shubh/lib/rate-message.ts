// Builds the "gold rate changed" notification: one rate per line, with a playful headline that
// matches the mood of the day (up, down, big move, unchanged). Pure, so it is easy to test.
import { inr } from "./pricing";

export interface RateRow { r24: number; r22: number; r20: number; r18: number }
export interface RateMessage { title: string; body: string; url: string; tag: string }

const TITLES = {
  upBig: ["🔥 Gold is on fire today!", "🚀 Sone ka bhaav aasman par!", "💥 Big jump! Gold shot up today"],
  up: ["📈 Gold is having a moment", "✨ Sone ka bhaav chadh gaya", "🪙 Gold just got a glow-up"],
  downBig: ["🎊 Jackpot day! Gold price fell", "💥 Big drop! Gold is cheaper today", "🎉 Sone hua sasta! Shopping time?"],
  down: ["📉 Gold took a little dip", "🛍️ Good news: gold dipped today", "😍 Sone thoda sasta hua"],
  flat: ["😌 Gold is chilling today", "⚖️ Steady as ever: gold rate unchanged"],
  first: ["✨ Today's gold rate is here", "🪙 Fresh gold rates, just for you"],
};
const TAGLINES = {
  up: ["Your jewellery box just got more valuable 😉", "Planning a purchase? Today's rate is live in the app."],
  down: ["Your dream necklace just got friendlier on the wallet 💛", "Wishlist, meet today's lower rate 🛍️"],
  flat: ["No surprises today. A good day to browse in peace 🧘", "Same rate, same sparkle ✨"],
  first: ["Tap to see today's rate for every karat 💛"],
};

const KARATS: [keyof RateRow, string][] = [["r22", "22K"], ["r24", "24K"], ["r20", "20K"], ["r18", "18K"]];

/** `pick(n)` returns a number from 0 to n-1; it is injectable so tests can be exact. */
export function goldRateMessage(now: RateRow, before: RateRow | null, pick: (n: number) => number = (n) => Math.floor(Math.random() * n)): RateMessage {
  const one = <T,>(xs: T[]) => xs[pick(xs.length)];
  const diff22 = before ? now.r22 - before.r22 : 0;
  const pct22 = before && before.r22 ? (Math.abs(diff22) / before.r22) * 100 : 0;
  const big = Math.abs(diff22) >= 100 || pct22 >= 0.8;
  const mood: "first" | "up" | "down" | "flat" = !before ? "first" : diff22 > 0 ? "up" : diff22 < 0 ? "down" : "flat";
  const title = one(mood === "up" ? (big ? TITLES.upBig : TITLES.up) : mood === "down" ? (big ? TITLES.downBig : TITLES.down) : TITLES[mood]);

  const lines = KARATS.map(([k, label]) => {
    const d = before ? now[k] - before[k] : 0;
    const move = !before ? "" : d > 0 ? ` · ▲ ${inr(d)}` : d < 0 ? ` · ▼ ${inr(-d)}` : " · no change";
    return `${label} · ${inr(now[k])}/g${move}`;
  });
  lines.push("", one(TAGLINES[mood]));
  return { title, body: lines.join("\n"), url: "/gold-rate", tag: "gold-rate" };
}
