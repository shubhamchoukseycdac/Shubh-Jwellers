export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <div className="skeleton aspect-[4/3] w-full md:aspect-[8/3]" />
      <div className="mx-auto max-w-7xl px-4 py-10">
        <div className="skeleton mx-auto h-9 w-64 rounded-lg" />
        <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton aspect-[4/5] rounded-2xl" />)}
        </div>
      </div>
    </div>
  );
}
