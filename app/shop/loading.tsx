export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <div className="skeleton mb-8 h-10 w-72 rounded-lg" />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:ml-[300px]">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i}>
            <div className="skeleton aspect-square rounded-2xl" />
            <div className="skeleton mt-3 h-5 w-3/4 rounded" />
            <div className="skeleton mt-2 h-4 w-1/2 rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}
