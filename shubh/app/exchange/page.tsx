import type { Metadata } from "next";
import { ChevronDown, Scale, ScanSearch, Sparkles, Wallet } from "lucide-react";
import CountUp from "@/components/CountUp";
import ExchangeCalculator from "@/components/ExchangeCalculator";
import ProductArt from "@/components/ProductArt";
import Reveal from "@/components/Reveal";
import StoreFinder from "@/components/StoreFinder";
import { getGoldRates, getStores } from "@/lib/data";
import { inr } from "@/lib/pricing";
import { EXCHANGE_STATS } from "@/lib/site-config";

export const metadata: Metadata = {
  title: "Gold exchange",
  description: "Bring your old gold jewellery. We weigh and test it in front of you and value it at today's gold rate.",
};
export const revalidate = 300;

const STEPS = [
  { icon: Sparkles, title: "Bring your jewellery", text: "Any gold jewellery, from any jeweller. Carry a photo ID and the bill if you have it." },
  { icon: ScanSearch, title: "Purity test, in front of you", text: "We check the karat and weigh the piece while you watch. You see the numbers." },
  { icon: Scale, title: "Valued at today's rate", text: "Weight × purity × the gold rate of the day. The same rate shown on our Gold Rate page." },
  { icon: Wallet, title: "Pick your next piece", text: "Use the value towards new jewellery and pay only the difference." },
];

const FAQ = [
  ["Can I exchange jewellery bought from another jeweller?", "Yes. We value gold on weight and purity, wherever it was bought."],
  ["How is my old gold valued?", "Pure gold weight (weight × purity) × the gold rate of that day. You see each number before you decide."],
  ["Do I have to buy something?", "Exchange is meant for buying new jewellery. Ask your nearest store about other options."],
  ["What should I carry?", "The jewellery, a photo ID, and the original bill if you still have it."],
  ["Can I lock today's rate?", "Ask in store about rate protection when you book a purchase in advance."],
];

export default async function ExchangePage() {
  const [gold, stores] = await Promise.all([getGoldRates(), getStores()]);
  return (
    <>
      {/* hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-maroon-dark via-maroon to-[#8c2145] text-ivory">
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-gold-light/10 blur-3xl" />
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 md:grid-cols-[1.2fr_1fr] md:py-24">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-gold-light">Gold exchange</p>
            <h1 className="mt-4 font-serif text-5xl font-bold leading-[1.02] sm:text-7xl">
              Old gold in.<br /><span className="gold-text">Something new out.</span>
            </h1>
            <p className="mt-5 max-w-lg text-ivory/80">
              We weigh and test your gold in front of you, and value it at today&apos;s rate: {inr(gold.rates[22])} per gram for 22K.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#stores" className="gold-btn sheen rounded-full px-7 py-3 text-sm font-semibold text-maroon-dark">Find a store</a>
              <a href="#estimate" className="rounded-full border border-gold-light/50 px-7 py-3 text-sm hover:bg-white/10">Estimate my gold</a>
            </div>
          </div>
          <div className="hidden justify-center md:flex">
            <div className="floaty aspect-square w-80 overflow-hidden rounded-[2.5rem] border border-gold-light/30 shadow-2xl">
              <ProductArt type="bangles" karat={22} id="exch" className="h-full w-full" />
            </div>
          </div>
        </div>
      </section>

      {/* numbers */}
      <section className="mx-auto -mt-10 max-w-6xl px-4">
        <Reveal>
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-line bg-line shadow-xl md:grid-cols-4">
            {EXCHANGE_STATS.map((s) => (
              <div key={s.label} className="bg-white p-6 text-center">
                <dd className="font-serif text-4xl font-bold text-maroon sm:text-5xl"><CountUp value={s.value} suffix={s.suffix} /></dd>
                <dt className="mt-1 text-sm text-muted">{s.label}</dt>
              </div>
            ))}
          </dl>
        </Reveal>
      </section>

      {/* how it works */}
      <section className="mx-auto max-w-7xl px-4 pt-20">
        <Reveal>
          <h2 className="section-title text-center font-serif text-4xl font-bold text-maroon sm:text-5xl">How exchange works</h2>
          <ol className="mt-12 grid gap-5 md:grid-cols-4">
            {STEPS.map((s, i) => (
              <li key={s.title} className="relative rounded-3xl bg-cream p-6">
                <span className="absolute right-5 top-4 font-serif text-5xl font-bold text-gold/25">0{i + 1}</span>
                <s.icon className="text-gold" size={28} />
                <h3 className="mt-4 font-serif text-2xl font-semibold">{s.title}</h3>
                <p className="mt-1 text-sm text-muted">{s.text}</p>
              </li>
            ))}
          </ol>
        </Reveal>
      </section>

      {/* estimate */}
      <section id="estimate" className="mx-auto grid max-w-5xl items-center gap-10 px-4 pt-20 md:grid-cols-2">
        <Reveal>
          <h2 className="font-serif text-4xl font-bold text-maroon sm:text-5xl">Know roughly what you have</h2>
          <p className="mt-4 text-muted">Weigh your jewellery at home, pick the karat stamped on it, and get a quick estimate using the live gold rate.</p>
        </Reveal>
        <Reveal delay={120}><ExchangeCalculator rates={gold.rates} /></Reveal>
      </section>

      {/* stores */}
      <section id="stores" className="mx-auto max-w-6xl scroll-mt-32 px-4 pt-20">
        <Reveal>
          <h2 className="section-title text-center font-serif text-4xl font-bold text-maroon sm:text-5xl">Stores for exchange</h2>
          <p className="mx-auto mt-4 max-w-lg text-center text-muted">Walk in at any of these stores. Pick your city.</p>
          <div className="mt-10"><StoreFinder stores={stores} /></div>
        </Reveal>
      </section>

      {/* faq */}
      <section className="mx-auto max-w-3xl px-4 pt-20">
        <Reveal>
          <h2 className="section-title text-center font-serif text-4xl font-bold text-maroon sm:text-5xl">Good to know</h2>
          <div className="mt-10 divide-y divide-line rounded-3xl border border-line bg-white">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group p-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
                  {q} <ChevronDown size={18} className="shrink-0 transition group-open:rotate-180" />
                </summary>
                <p className="mt-3 text-sm text-muted">{a}</p>
              </details>
            ))}
          </div>
        </Reveal>
      </section>
    </>
  );
}
