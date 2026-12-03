"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import BrandLoader from "@/components/BrandLoader";
import Script from "next/script";
import { useRouter } from "next/navigation";
import { useCart } from "@/components/cart";
import { reportIssue } from "@/lib/issue";
import { loadProfile } from "@/lib/profile";
import { onUserChange } from "@/lib/session";
import { hasSupabase, supabase } from "@/lib/supabase";
import { track } from "@/lib/track";

declare global { interface Window { Razorpay?: any } }

const EMPTY = { name: "", phone: "", line1: "", line2: "", city: "", state: "", pincode: "" };

export default function CheckoutPage() {
  const router = useRouter();
  const cart = useCart();
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [a, setA] = useState(EMPTY);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof EMPTY, v: string) => setA((p) => ({ ...p, [k]: v }));

  useEffect(() => {
    if (!hasSupabase) return setSignedIn(false);
    supabase().auth.getSession().then(({ data }) => setSignedIn(Boolean(data.session)));
    // fill the address from the saved profile, so a returning customer only has to pay
    return onUserChange((u) => {
      if (!u) return;
      loadProfile(u).then((p) => setA((cur) => cur.line1 || cur.name ? cur : ({
        name: p.full_name, phone: p.mobile, line1: p.address_line1, line2: p.address_line2, city: p.city, state: p.state, pincode: p.pincode,
      }))).catch(() => undefined);
    });
  }, []);

  if (signedIn === null) return <BrandLoader />;
  if (!signedIn)
    return (
      <div className="mx-auto max-w-md py-28 text-center">
        <h1 className="font-serif text-4xl font-bold text-maroon">Sign in to check out</h1>
        <p className="mt-2 text-muted">Your cart is saved and will be waiting for you.</p>
        <Link href="/login?next=/checkout" className="mt-6 inline-block rounded-full bg-maroon px-7 py-3 text-sm text-ivory">Sign in or create account</Link>
      </div>
    );
  if (!cart.count)
    return (
      <div className="mx-auto max-w-md py-28 text-center">
        <h1 className="font-serif text-4xl font-bold text-maroon">Your cart is empty</h1>
        <Link href="/shop" className="mt-6 inline-block rounded-full bg-maroon px-7 py-3 text-sm text-ivory">Browse jewellery</Link>
      </div>
    );

  const pay = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(""); setBusy(true);
    try {
      const sb = supabase();
      const { data } = await sb.auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw new Error("Your session expired. Please sign in again.");

      const res = await fetch("/api/checkout/create", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ slugs: cart.slugs, address: a }),
      });
      const o = await res.json();
      if (!res.ok) { void reportIssue("checkout_error", o.error ?? "Could not start payment", { stage: "create" }); throw new Error(o.error ?? "Could not start payment."); }
      track("checkout_start", { meta: { items: cart.count } });
      if (!window.Razorpay) throw new Error("Payment window failed to load. Check your connection and retry.");

      const rzp = new window.Razorpay({
        key: o.keyId,
        order_id: o.razorpayOrderId,
        amount: o.amount,
        currency: "INR",
        name: "Shubh Jewellers",
        description: "Gold jewellery order",
        prefill: { name: o.name, email: o.email, contact: o.phone },
        theme: { color: "#6e1530" },
        modal: { ondismiss: () => setBusy(false) },
        handler: async (r: any) => {
          const v = await fetch("/api/checkout/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
            body: JSON.stringify(r),
          });
          if (v.ok) { cart.clear(); router.push("/orders?paid=1"); }
          else {
            void reportIssue("payment_failed", "Paid but could not be confirmed", { stage: "verify", payment_id: r.razorpay_payment_id, order_id: o.orderId });
            setBusy(false);
            setError("We received your payment but could not confirm it automatically. Please contact us with your payment ID: " + r.razorpay_payment_id);
          }
        },
      });
      rzp.on("payment.failed", (r: any) => { void reportIssue("payment_failed", r?.error?.description ?? "Payment failed", { stage: "pay", order_id: o.orderId, code: r?.error?.code }); setBusy(false); setError(r?.error?.description ?? "Payment failed. You can try again."); });
      rzp.open();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setBusy(false);
    }
  };

  const f = (k: keyof typeof EMPTY, label: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="block text-sm font-medium">{label}
      <input className="field mt-1" value={a[k]} onChange={(e) => set(k, e.target.value)} {...extra} />
    </label>
  );

  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
      <h1 className="font-serif text-4xl font-bold text-maroon">Delivery address</h1>
      <form onSubmit={pay} className="mt-6 space-y-4 rounded-3xl border border-line bg-white p-6">
        {f("name", "Full name", { required: true, autoComplete: "name" })}
        {f("phone", "Mobile number", { required: true, inputMode: "numeric", maxLength: 10, autoComplete: "tel-national", placeholder: "10-digit number" })}
        {f("line1", "Address line 1", { required: true, autoComplete: "address-line1" })}
        {f("line2", "Address line 2 (optional)", { autoComplete: "address-line2" })}
        <div className="grid grid-cols-2 gap-3">
          {f("city", "City", { required: true, autoComplete: "address-level2" })}
          {f("state", "State", { required: true, autoComplete: "address-level1" })}
        </div>
        {f("pincode", "Pincode", { required: true, inputMode: "numeric", maxLength: 6, autoComplete: "postal-code" })}
        {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        <button className="gold-btn w-full rounded-full py-3 text-sm font-semibold text-maroon-dark disabled:opacity-60" disabled={busy}>
          {busy ? "Opening secure payment…" : "Pay securely with Razorpay"}
        </button>
        <p className="text-center text-xs text-muted">UPI, cards and netbanking. <Link href="/cart" className="underline">Back to cart</Link></p>
      </form>
    </div>
  );
}
