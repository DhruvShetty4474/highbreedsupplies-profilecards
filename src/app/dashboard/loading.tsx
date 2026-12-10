/** Shown instantly on every dashboard click while the server builds the page. */
export default function Loading() {
  return (
    <div className="animate-pulse space-y-6" aria-busy="true" aria-label="Loading">
      <div className="space-y-2">
        <div className="h-8 w-56 rounded-lg bg-hb-sand/60" />
        <div className="h-3 w-72 rounded bg-hb-sand/50" />
      </div>
      <div className="h-28 rounded-xl border border-hb-sand/60 bg-white" />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="h-64 rounded-xl border border-hb-sand/60 bg-white" />
        <div className="h-64 rounded-xl border border-hb-sand/60 bg-white" />
      </div>
    </div>
  );
}
