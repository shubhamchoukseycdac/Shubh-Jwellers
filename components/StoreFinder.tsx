"use client";
import { useState } from "react";
import { MapPin, MessageCircle, Phone } from "lucide-react";
import type { Store } from "@/lib/types";

export default function StoreFinder({ stores }: { stores: Store[] }) {
  const cities = [...new Set(stores.map((s) => s.city))];
  const [city, setCity] = useState("All");
  const wa = process.env.NEXT_PUBLIC_WHATSAPP;
  const list = stores.filter((s) => city === "All" || s.city === city);
  const chip = (on: boolean) => `rounded-full border px-5 py-2 text-sm font-medium transition ${on ? "border-maroon bg-maroon text-ivory" : "border-line bg-white hover:border-gold"}`;
  return (
    <div>
      <div className="flex flex-wrap justify-center gap-2" role="tablist" aria-label="Choose a city">
        {["All", ...cities].map((c) => (
          <button key={c} role="tab" aria-selected={city === c} onClick={() => setCity(c)} className={chip(city === c)}>{c}</button>
        ))}
      </div>
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {list.map((s) => (
          <article key={s.id} className="rounded-3xl border border-line bg-white p-6 transition hover:-translate-y-0.5 hover:shadow-lg">
            <p className="text-xs font-semibold uppercase tracking-widest text-gold">{s.city}</p>
            <h3 className="mt-1 font-serif text-2xl font-bold">{s.name}</h3>
            <p className="mt-2 flex gap-2 text-sm text-muted"><MapPin size={16} className="mt-0.5 shrink-0" /> {s.address}</p>
            <div className="mt-4 flex flex-wrap gap-2 text-sm">
              <a className="inline-flex items-center gap-1.5 rounded-full bg-maroon px-4 py-2 font-medium text-ivory hover:bg-maroon-dark" target="_blank" rel="noopener"
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${s.name} ${s.address}`)}`}>
                <MapPin size={15} /> Directions
              </a>
              {s.phone && (
                <a className="inline-flex items-center gap-1.5 rounded-full border border-line px-4 py-2 hover:border-maroon" href={`tel:${s.phone.replace(/\s/g, "")}`}>
                  <Phone size={15} /> Call
                </a>
              )}
              {wa && (
                <a className="inline-flex items-center gap-1.5 rounded-full border border-line px-4 py-2 hover:border-maroon" target="_blank" rel="noopener"
                  href={`https://wa.me/${wa}?text=${encodeURIComponent(`Hi, I'd like to book a gold exchange visit at ${s.name}.`)}`}>
                  <MessageCircle size={15} /> Book a visit
                </a>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
