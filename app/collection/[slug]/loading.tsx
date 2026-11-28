export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <div className="skeleton h-72 w-full" />
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-4 py-14 md:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton aspect-square rounded-2xl" />)}
      </div>
    </div>
  );
}
