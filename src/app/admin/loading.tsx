export default function Loading() {
  return (
    <div className="animate-pulse space-y-5 lg:space-y-6" aria-busy="true" aria-label="Loading">
      <div className="space-y-2">
        <div className="h-7 w-72 max-w-full rounded-lg bg-hb-sand/60" />
        <div className="h-4 w-40 rounded bg-hb-sand/50" />
      </div>
      <div className="h-28 rounded-xl bg-white" />
      <div className="grid gap-5 lg:grid-cols-3 lg:gap-6">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-64 rounded-xl bg-white" />
        ))}
      </div>
    </div>
  );
}
