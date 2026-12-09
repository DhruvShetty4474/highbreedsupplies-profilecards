/**
 * Daily card activations, last 30 days (IST). Single series → no legend; the title names it.
 * Bars: 2px gaps, 4px rounded tops on the baseline, recessive axis; hover/focus shows the exact
 * value. A visually hidden table carries the same data for screen readers.
 */
export type DayCount = { day: string; n: number }; // day = YYYY-MM-DD (IST)

const fmtDay = (d: string, opts: Intl.DateTimeFormatOptions) =>
  new Date(`${d}T00:00:00Z`).toLocaleDateString("en-IN", { ...opts, timeZone: "UTC" });

export function ActivationsChart({ days }: { days: DayCount[] }) {
  const max = Math.max(1, ...days.map((d) => d.n));
  const total = days.reduce((a, d) => a + d.n, 0);
  const H = 120;

  return (
    <figure className="rounded-xl border border-hb-sand/80 bg-white p-4 sm:p-5">
      <figcaption className="flex items-baseline justify-between gap-3">
        <span className="text-[13px] font-semibold text-hb-forest">Card activations · last 30 days</span>
        <span className="text-xs tabular-nums text-stone-500">{total} total</span>
      </figcaption>

      {total === 0 ? (
        <p className="mt-6 grid h-[120px] place-items-center rounded-lg bg-hb-fog/60 text-sm text-stone-500">
          No cards activated in the last 30 days.
        </p>
      ) : (
        <div className="mt-4 flex gap-3">
          {/* y labels: just the max and 0, recessive */}
          <div className="flex w-5 shrink-0 flex-col justify-between text-right text-[11px] tabular-nums text-stone-400" style={{ height: H }} aria-hidden>
            <span>{max}</span>
            <span>0</span>
          </div>
          <div className="min-w-0 flex-1">
            <div className="relative flex items-end gap-[2px] border-b border-hb-sand" style={{ height: H }}>
              <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-hb-sand/70" />
              {days.map((d) => {
                const h = d.n ? Math.max((d.n / max) * H, 4) : 0;
                const label = `${fmtDay(d.day, { day: "numeric", month: "short" })}: ${d.n} ${d.n === 1 ? "activation" : "activations"}`;
                return (
                  <div key={d.day} className="group relative flex h-full flex-1 items-end rounded-sm transition-colors hover:bg-hb-fog/70" title={label}>
                    {/* hit target is the full column, wider than the bar */}
                    <span
                      className={`hb-grow-y block w-full rounded-t-[4px] transition-colors ${d.n ? "bg-[#147A5A] group-hover:bg-[#0B5C45]" : ""}`}
                      style={{ height: h }}
                    />
                    <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-hb-ink px-2 py-1 text-[11px] text-white shadow-soft group-hover:block">
                      {label}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="mt-1.5 flex justify-between text-[11px] text-stone-400" aria-hidden>
              <span>{fmtDay(days[0].day, { day: "numeric", month: "short" })}</span>
              <span>Today</span>
            </div>
          </div>
        </div>
      )}

      <table className="sr-only">
        <caption>Card activations per day, last 30 days</caption>
        <thead><tr><th>Day</th><th>Activations</th></tr></thead>
        <tbody>
          {days.map((d) => (
            <tr key={d.day}><td>{d.day}</td><td>{d.n}</td></tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
