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
    "hb-focus h-10 w-full min-w-0 rounded-xl border border-hb-sand bg-white px-2 text-sm text-hb-ink [color-scheme:light] sm:w-auto sm:px-3";

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-hb-sand/80 bg-white p-4 shadow-soft lg:flex-row lg:items-center lg:justify-between">
      <div className="flex flex-wrap gap-1.5">
        {list.map((p) => {
          const on = p.from === from && p.to === to;
          return (
            <button
              key={p.label}
              type="button"
              onClick={() => go(p.from, p.to)}
              className={`rounded-full px-3.5 py-2 text-xs font-semibold transition ${
                on ? "bg-hb-deep text-white" : "border border-hb-sand bg-white text-hb-forest hover:bg-hb-mist"
              }`}
            >
              {p.label}
            </button>
          );
        })}
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:flex">
        <CalendarDays className="hidden h-4 w-4 text-hb-leaf sm:block" />
        <input
          type="date"
          aria-label="From"
          value={from}
          max={to}
          onChange={(e) => e.target.value && go(e.target.value, to)}
          className={input}
        />
        <span className="text-sm text-hb-leaf">to</span>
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
