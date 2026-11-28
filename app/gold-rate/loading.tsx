export default function Loading() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10" aria-busy="true" aria-label="Loading">
      <div className="skeleton h-12 w-56 rounded-lg" />
      <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton h-28 rounded-2xl" />)}
      </div>
      <div className="skeleton mt-8 h-96 rounded-3xl" />
    </div>
  );
}
