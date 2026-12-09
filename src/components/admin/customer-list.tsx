"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { CustomerActions } from "@/components/admin/customer-actions";

export type CustomerRow = {
  user_id: string;
  name: string;
  username: string;
  avatar_url: string | null;
  hue: number;
  initials: string;
  manager: boolean;
  deactivated: boolean;
  views: number;
  shares: number;
  saves: number;
};

const num = (n: number) => n.toLocaleString("en-IN");
const COLS = "md:grid-cols-[minmax(0,1fr)_repeat(3,4.5rem)_8.5rem]";

/** Searchable customer list: name opens the editor, numbers on the right, actions last. */
export function CustomerList({ rows }: { rows: CustomerRow[] }) {
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return t ? rows.filter((r) => r.name.toLowerCase().includes(t) || r.username.toLowerCase().includes(t)) : rows;
  }, [q, rows]);

  return (
    <div className="space-y-3">
      <label className="relative block sm:max-w-sm">
        <span className="sr-only">Search customers</span>
        <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by name or username"
          className="hb-focus h-10 w-full rounded-lg border border-hb-sand bg-white pl-9 pr-3 text-sm text-hb-ink placeholder:text-stone-400"
        />
      </label>

      <div className="rounded-xl border border-hb-sand/80 bg-white">
        <div className={`hidden items-center gap-2 border-b border-hb-sand/60 px-4 py-2 text-xs text-stone-500 md:grid ${COLS}`}>
          <span>Customer</span>
          <span className="text-right">Views</span>
          <span className="text-right">Shares</span>
          <span className="text-right">Saved</span>
          <span />
        </div>

        {list.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-stone-500">
            {rows.length === 0 ? "No customers yet." : `Nothing matches “${q}”.`}
          </p>
        ) : (
          <ul className="divide-y divide-hb-sand/60">
            {list.map((r) => (
              <li
                key={r.user_id}
                className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-4 py-3 transition-colors first:rounded-t-xl last:rounded-b-xl hover:bg-hb-fog md:first:rounded-t-none ${COLS}`}
              >
                <Link href={`/admin/customers/${r.user_id}`} className="hb-focus flex min-w-0 items-center gap-3 rounded-md">
                  <span
                    className={`grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full text-xs font-semibold text-white ${r.deactivated ? "opacity-50 grayscale" : ""}`}
                    style={{ backgroundColor: `hsl(${r.hue} 38% 40%)` }}
                  >
                    {r.avatar_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={r.avatar_url} alt="" className="h-full w-full object-cover" />
                    ) : (
                      r.initials
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-2">
                      <span className={`truncate text-sm font-medium ${r.deactivated ? "text-stone-500" : "text-hb-ink"}`}>{r.name}</span>
                      {r.manager ? (
                        <span className="shrink-0 rounded bg-hb-fog px-1.5 py-px text-[11px] font-medium text-hb-forest ring-1 ring-hb-sand">Manager</span>
                      ) : null}
                      {r.deactivated ? (
                        <span className="shrink-0 rounded bg-red-50 px-1.5 py-px text-[11px] font-medium text-hb-danger ring-1 ring-red-200">Deactivated</span>
                      ) : null}
                    </span>
                    <span className="block truncate text-xs text-stone-500">
                      @{r.username}
                      <span className="md:hidden"> · {num(r.views)} views · {num(r.shares)} shares</span>
                    </span>
                  </span>
                </Link>
                {[r.views, r.shares, r.saves].map((v, i) => (
                  <span key={i} className="hidden text-right text-sm tabular-nums text-hb-ink md:block">{num(v)}</span>
                ))}
                <span className="flex justify-end">
                  <CustomerActions userId={r.user_id} username={r.username} name={r.name} deactivated={r.deactivated} />
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
