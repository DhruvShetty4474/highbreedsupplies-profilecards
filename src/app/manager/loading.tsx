export default function Loading() {
  return (
    <div className="animate-pulse space-y-6" aria-busy="true" aria-label="Loading">
      <div className="space-y-2">
        <div className="h-3 w-32 rounded bg-hb-sand/60" />
        <div className="h-9 w-64 rounded-lg bg-hb-sand/60" />
      </div>
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-28 rounded-xl border border-hb-sand/60 bg-white" />
        ))}
      </div>
      <div className="h-72 rounded-xl border border-hb-sand/60 bg-white" />
    </div>
  );
}
