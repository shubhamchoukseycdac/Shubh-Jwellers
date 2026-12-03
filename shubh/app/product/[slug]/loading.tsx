export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8" aria-busy="true" aria-label="Loading">
      <div className="skeleton mb-6 h-4 w-48 rounded" />
      <div className="grid gap-10 lg:grid-cols-2">
        <div className="skeleton aspect-square rounded-3xl" />
        <div className="space-y-4">
          <div className="skeleton h-6 w-32 rounded-full" />
          <div className="skeleton h-12 w-3/4 rounded-lg" />
          <div className="skeleton h-4 w-full rounded" />
          <div className="skeleton h-10 w-48 rounded-lg" />
          <div className="skeleton h-48 w-full rounded-2xl" />
        </div>
      </div>
    </div>
  );
}
