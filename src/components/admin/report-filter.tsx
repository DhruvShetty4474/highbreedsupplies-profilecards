"use client";

import { CalendarDays } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

const IST = 5.5 * 3600_000;
const day = (t: number) => new Date(t + IST).toISOString().slice(0, 10);

function presets() {
  const now = Date.now();
  const today = day(now);
  const ist = new Date(now + IST);
  const y = ist.getUTCFullYear();
  const m = ist.getUTCMonth();
  const lastMonthEnd = day(Date.UTC(y, m, 0) - IST + 12 * 3600_000);
  const fyStart = m >= 3 ? `${y}-04-01` : `${y - 1}-04-01`;
  return [
    { label: "Today", from: today, to: today },
    { label: "Last 7 days", from: day(now - 6 * 864e5), to: today },
    { label: "This month", from: `${today.slice(0, 8)}01`, to: today },
    { label: "Last month", from: `${lastMonthEnd.slice(0, 8)}01`, to: lastMonthEnd },
    { label: "This financial year", from: fyStart, to: today },
  ];
}

/** Date range for reports: one-tap presets or a custom range; applies instantly. */
export function ReportFilter({ from, to }: { from: string; to: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  function go(f: string, t: string) {
    const p = new URLSearchParams(params.toString());
    p.set("from", f);
    p.set("to", t);
    router.push(`${pathname}?${p}`);
  }

  const list = presets();
  const input =
    "hb-focus h-10 w-full min-w-0 rounded-lg border border-hb-sand bg-white px-2 text-sm tabular-nums text-hb-ink [color-scheme:light] sm:w-auto sm:px-3";

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div role="group" aria-label="Date range" className="flex w-fit max-w-full flex-wrap gap-0.5 rounded-lg border border-hb-sand bg-hb-fog p-0.5">
        {list.map((p) => {
          const on = p.from === from && p.to === to;
          return (
            <button
              key={p.label}
              type="button"
              onClick={() => go(p.from, p.to)}
              aria-pressed={on}
              className={`hb-focus rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                on ? "bg-white text-hb-ink shadow-sm ring-1 ring-hb-sand/80" : "text-stone-500 hover:text-hb-ink"
              }`}
            >
              {p.label}
            </button>
          );
        })}
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:flex">
        <CalendarDays aria-hidden className="hidden h-4 w-4 text-stone-400 sm:block" />
        <input
          type="date"
          aria-label="From"
          value={from}
          max={to}
          onChange={(e) => e.target.value && go(e.target.value, to)}
          className={input}
        />
        <span className="text-sm text-stone-500">to</span>
        <input
          type="date"
          aria-label="To"
          value={to}
          min={from}
          onChange={(e) => e.target.value && go(from, e.target.value)}
          className={input}
        />
      </div>
    </div>
  );
}
