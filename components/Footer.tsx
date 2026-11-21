export default function Footer() {
  return (
    <footer className="mt-24 bg-maroon-dark text-ivory/80">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-3">
        <div>
          <p className="font-serif text-2xl font-bold tracking-[0.18em] text-gold-light">AURUM</p>
          <p className="mt-3 max-w-xs text-sm">Fine gold jewellery, priced openly at the day&apos;s gold rate.</p>
        </div>
        <div className="text-sm">
          <p className="mb-2 font-semibold text-ivory">How we price</p>
          <p>Weight × today&apos;s gold rate + making charges + 3% GST. No hidden numbers.</p>
        </div>
        <div className="text-sm">
          <p className="mb-2 font-semibold text-ivory">Visit or call</p>
          <p>Add your store address and phone here.</p>
        </div>
      </div>
      <p className="border-t border-white/10 py-4 text-center text-xs">
        © {new Date().getFullYear()} Aurum Jewellers · <a href="/admin" className="underline-offset-2 hover:underline">Admin</a>
      </p>
    </footer>
  );
}
