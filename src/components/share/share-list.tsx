"use client";

import { Check, ChevronRight, Copy, ExternalLink, Search } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

export type ShareRow = {
  user_id: string;
  name: string;
  username: string;
  avatar_url: string | null;
  manager: boolean;
  hue: number;
  initials: string;
  url: string;
  views: number;
  shares: number;
  saves: number;
  leads: number;
};

const num = (n: number) => n.toLocaleString("en-IN");

/** Searchable list of customer pages with copy/open actions and their numbers. */
export function ShareList({ rows }: { rows: ShareRow[] }) {
  const [q, setQ] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return t ? rows.filter((r) => r.name.toLowerCase().includes(t) || r.username.toLowerCase().includes(t)) : rows;
  }, [q, rows]);

  async function copy(r: ShareRow) {
    try {
      await navigator.clipboard.writeText(r.url);
      setCopied(r.user_id);
      window.setTimeout(() => setCopied((c) => (c === r.user_id ? null : c)), 1500);
    } catch {
      /* clipboard blocked: the link is still visible to copy by hand */
    }
  }

  const iconBtn =
    "hb-focus grid h-9 w-9 place-items-center rounded-lg text-stone-500 transition-colors hover:bg-hb-fog hover:text-hb-ink";

  return (
    <div className="space-y-3">
      <label className="relative block sm:max-w-sm">
        <span className="sr-only">Search pages</span>
        <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search customers and managers"
          className="hb-focus h-10 w-full rounded-lg border border-hb-sand bg-white pl-9 pr-3 text-sm text-hb-ink placeholder:text-stone-400"
        />
      </label>

      <div className="overflow-hidden rounded-xl border border-hb-sand/80 bg-white">
        {/* Column labels (desktop) */}
        <div className="hidden grid-cols-[minmax(0,1fr)_repeat(4,4.5rem)_6.5rem] items-center gap-2 border-b border-hb-sand/60 px-4 py-2 text-xs text-stone-500 md:grid">
          <span>Page</span>
          <span className="text-right">Views</span>
          <span className="text-right">Shares</span>
          <span className="text-right">Saved</span>
          <span className="text-right">Leads</span>
          <span />
        </div>

        {list.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-stone-500">
            {rows.length === 0 ? "No pages yet." : `Nothing matches “${q}”.`}
          </p>
        ) : (
          <ul className="divide-y divide-hb-sand/60">
            {list.map((r) => (
              <li
                key={r.user_id}
                className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-4 py-3 transition-colors hover:bg-hb-fog md:grid-cols-[minmax(0,1fr)_repeat(4,4.5rem)_6.5rem]"
              >
                <Link href={`/admin/share/${r.user_id}`} className="hb-focus flex min-w-0 items-center gap-3 rounded-md">
                  <span
                    className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full text-xs font-semibold text-white"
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
                      <span className="truncate text-sm font-medium text-hb-ink">{r.name}</span>
                      {r.manager ? <span className="shrink-0 rounded bg-hb-fog px-1.5 py-px text-[11px] font-medium text-hb-forest ring-1 ring-hb-sand">Manager</span> : null}
                    </span>
                    <span className="block truncate text-xs text-stone-500">
                      /{r.username}
                      <span className="md:hidden"> · {num(r.views)} views · {num(r.leads)} leads</span>
                    </span>
                  </span>
                </Link>
                {[r.views, r.shares, r.saves, r.leads].map((v, i) => (
                  <span key={i} className="hidden text-right text-sm tabular-nums text-hb-ink md:block">{num(v)}</span>
                ))}
                <span className="flex items-center justify-end gap-0.5">
                  <button type="button" onClick={() => copy(r)} className={iconBtn} title="Copy link" aria-label={`Copy link to ${r.name}'s page`}>
                    {copied === r.user_id ? <Check className="h-4 w-4 text-[#147A5A]" /> : <Copy className="h-4 w-4" />}
                  </button>
                  <a href={r.url} target="_blank" rel="noreferrer" className={iconBtn} title="Open page" aria-label={`Open ${r.name}'s page in a new tab`}>
                    <ExternalLink className="h-4 w-4" />
                  </a>
                  <Link href={`/admin/share/${r.user_id}`} className={iconBtn} title="QR & share tools" aria-label={`QR code and share tools for ${r.name}`}>
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <p aria-live="polite" className="sr-only">{copied ? "Link copied" : ""}</p>
    </div>
  );
}
