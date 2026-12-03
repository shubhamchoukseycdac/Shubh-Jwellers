import Link from "next/link";
export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl py-32 text-center">
      <h1 className="font-serif text-4xl font-bold text-maroon">Piece not found</h1>
      <p className="mt-2 text-muted">It may have been sold or moved.</p>
      <Link href="/shop" className="mt-6 inline-block rounded-full bg-maroon px-6 py-3 text-sm text-ivory">Browse jewellery</Link>
    </div>
  );
}
