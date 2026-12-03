"use client";
import { useState } from "react";
import { Truck } from "lucide-react";

export default function PincodeCheck() {
  const [pin, setPin] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const check = (e: React.FormEvent) => {
    e.preventDefault();
    // Replace with a real serviceability lookup when you add shipping.
    setMsg(/^[1-9][0-9]{5}$/.test(pin) ? `Delivery to ${pin} in 5–7 days, insured.` : "Enter a valid 6-digit pincode.");
  };
  return (
    <form onSubmit={check} className="rounded-2xl border border-line bg-white p-4">
      <label htmlFor="pin" className="flex items-center gap-2 text-sm font-medium">
        <Truck size={16} className="text-gold" /> Check delivery
      </label>
      <div className="mt-2 flex gap-2">
        <input
          id="pin" value={pin} inputMode="numeric" maxLength={6}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
          placeholder="Pincode"
          className="w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-gold"
        />
        <button className="rounded-lg bg-maroon px-4 text-sm font-medium text-ivory hover:bg-maroon-dark">Check</button>
      </div>
      {msg && <p role="status" className="mt-2 text-xs text-muted">{msg}</p>}
    </form>
  );
}
