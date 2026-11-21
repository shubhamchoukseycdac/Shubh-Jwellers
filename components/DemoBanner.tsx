/** Shown only when NEXT_PUBLIC_DEMO=true, so visitors know no real money is involved. */
export default function DemoBanner() {
  if (process.env.NEXT_PUBLIC_DEMO !== "true") return null;
  return (
    <div role="note" className="bg-gold-light/40 px-4 py-2 text-center text-xs text-maroon-dark">
      <b>Demo project.</b> Payments run in Razorpay test mode and no real money is charged. Try UPI{" "}
      <code className="rounded bg-white/70 px-1">success@razorpay</code> or test card{" "}
      <code className="rounded bg-white/70 px-1">4111 1111 1111 1111</code> with any future expiry and CVV.
    </div>
  );
}
