"use client";

import { CardManagerSelect } from "@/components/admin/card-manager-select";
import { CardRowActions } from "@/components/admin/card-row-actions";
import type { CardStatus } from "@/lib/types";
import { Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

export type AdminCardRow = {
  card_id: string;
  status: CardStatus;
  owner_name: string | null;
  batch_label: string | null;
  manager_id: string | null;
  /** Only when a manager generated one. */
  code: string | null;
  /** When the code stops working; the table hides it then. */
  code_expires_at?: string | null;
  /** Super admin only. */
  token?: string;
  programming?: string;
};

type Manager = { user_id: string; full_name: string; username: string };

/** Status = a small dot + text label (never colour alone). */
const STATUS: Record<CardStatus, { label: string; dot: string }> = {
  UNCLAIMED: { label: "Not active", dot: "bg-stone-300" },
  RESERVED: { label: "Awaiting payment", dot: "bg-amber-500" },
  ACTIVE: { label: "Active", dot: "bg-hb-leaf" },
  BLOCKED: { label: "Deactivated", dot: "bg-hb-danger" },
};
function StatusLabel({ s, className = "" }: { s: CardStatus; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium text-stone-600 ${className}`}>
      <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${STATUS[s].dot}`} />
      {STATUS[s].label}
    </span>
  );
}
const FILTERS: ("ALL" | CardStatus)[] = ["ALL", "ACTIVE", "UNCLAIMED", "RESERVED", "BLOCKED"];

export function AdminCardTable({
  cards,
  managers,
  isSuperAdmin,
}: {
  cards: AdminCardRow[];
  managers: Manager[];
  isSuperAdmin: boolean;
}) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"ALL" | CardStatus>("ALL");
  // Codes last seconds to minutes: re-check every few seconds so an expired one disappears.
  const [now, setNow] = useState(() => Date.now());
  const hasCodes = cards.some((c) => c.code);
  useEffect(() => {
    if (!hasCodes) return;
    const t = window.setInterval(() => setNow(Date.now()), 5000);
    return () => window.clearInterval(t);
  }, [hasCodes]);
  const codeOf = (c: AdminCardRow) =>
    c.code && c.code_expires_at && new Date(c.code_expires_at).getTime() > now ? c.code : null;

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return cards.filter(
      (c) =>
        (filter === "ALL" || c.status === filter) &&
        (!needle ||
          c.card_id.toLowerCase().includes(needle) ||
          (c.owner_name ?? "").toLowerCase().includes(needle) ||
          (c.batch_label ?? "").toLowerCase().includes(needle))
    );
  }, [cards, q, filter]);

  const count = (s: CardStatus) => cards.filter((c) => c.status === s).length;

  return (
    <section className="rounded-xl border border-hb-sand/80 bg-white">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 border-b border-hb-sand/80 p-4 sm:flex-row sm:items-center sm:justify-between">
        <label className="relative w-full sm:max-w-xs">
          <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            type="search"
            aria-label="Search cards"
            placeholder="Card, customer or batch"
            className="hb-focus h-10 w-full rounded-lg border border-hb-sand bg-white pl-9 pr-3 text-sm text-hb-ink placeholder:text-stone-400"
          />
        </label>
        <div role="group" aria-label="Filter by status" className="flex w-fit max-w-full flex-wrap gap-0.5 rounded-lg border border-hb-sand bg-hb-fog p-0.5 text-xs font-semibold">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              aria-pressed={filter === f}
              className={`hb-focus rounded-md px-2.5 py-1.5 transition-colors ${
                filter === f ? "bg-white text-hb-ink shadow-sm ring-1 ring-hb-sand/80" : "text-stone-500 hover:text-hb-ink"
              }`}
            >
              {f === "ALL" ? "All" : STATUS[f].label}{" "}
              <span className="tabular-nums text-stone-400">{f === "ALL" ? cards.length : count(f)}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Header (desktop) */}
      <div className="hidden grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_150px_200px_minmax(0,1.2fr)] items-center gap-4 border-b border-hb-sand/60 px-5 py-2 text-xs text-stone-500 lg:grid">
        <span>Card</span>
        <span>Batch</span>
        <span>Status</span>
        <span>Manager</span>
        <span className="text-right">Actions</span>
      </div>

      {list.length === 0 ? (
        <p className="px-5 py-12 text-center text-sm text-stone-500">
          {cards.length === 0 ? "No cards yet." : "No cards match."}
        </p>
      ) : (
        <ul className="divide-y divide-hb-sand/60">
          {list.map((c) => (
            <li
              key={c.card_id}
              className="grid gap-2 px-4 py-3 transition-colors last:rounded-b-xl hover:bg-hb-fog/60 sm:px-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_150px_200px_minmax(0,1.2fr)] lg:items-center lg:gap-4"
            >
              {/* Card */}
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-semibold text-hb-ink">{c.card_id}</span>
                  {codeOf(c) ? (
                    <span
                      title="Activation code"
                      className="rounded bg-hb-fog px-1.5 py-px font-mono text-xs font-medium tracking-wider text-hb-forest ring-1 ring-hb-sand"
                    >
                      {codeOf(c)}
                    </span>
                  ) : null}
                  <StatusLabel s={c.status} className="lg:hidden" />
                </div>
                <p className={`mt-0.5 truncate text-sm ${c.owner_name ? "text-hb-ink" : "text-stone-400"}`}>{c.owner_name ?? "No customer yet"}</p>
                {isSuperAdmin && c.token ? (
                  <p className="mt-0.5 truncate font-mono text-[11px] text-stone-400">
                    {c.token} · {c.programming}
                  </p>
                ) : null}
              </div>

              {/* Batch */}
              <p className="truncate text-sm text-stone-600">
                <span className="text-xs text-stone-400 lg:hidden">Batch </span>
                {c.batch_label ?? "—"}
              </p>

              {/* Status (desktop) */}
              <StatusLabel s={c.status} className="hidden lg:inline-flex" />

              {/* Manager + actions: one row on phones, two grid columns on desktop */}
              <div className="flex flex-wrap items-center justify-between gap-2 lg:contents">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="text-xs text-stone-400 lg:hidden">Manager</span>
                  <CardManagerSelect cardId={c.card_id} managerId={c.manager_id} managers={managers} />
                </div>
                <div className="lg:flex lg:justify-end">
                  <CardRowActions cardId={c.card_id} status={c.status} isSuperAdmin={isSuperAdmin} />
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
