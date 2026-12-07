"use client";

import { CardManagerSelect } from "@/components/admin/card-manager-select";
import { CardRowActions } from "@/components/admin/card-row-actions";
import type { CardStatus } from "@/lib/types";
import { Search } from "lucide-react";
import { useMemo, useState } from "react";

export type AdminCardRow = {
  card_id: string;
  status: CardStatus;
  owner_name: string | null;
  batch_label: string | null;
  manager_id: string | null;
  /** Only when a manager generated one. */
  code: string | null;
  /** Super admin only. */
  token?: string;
  programming?: string;
};

type Manager = { user_id: string; full_name: string; username: string };

const STATUS: Record<CardStatus, { label: string; cls: string }> = {
  UNCLAIMED: { label: "Not active", cls: "bg-slate-100 text-slate-700 ring-slate-200" },
  RESERVED: { label: "Awaiting payment", cls: "bg-orange-50 text-orange-800 ring-orange-200" },
  ACTIVE: { label: "Active", cls: "bg-emerald-50 text-emerald-800 ring-emerald-200" },
  BLOCKED: { label: "Deactivated", cls: "bg-red-50 text-red-700 ring-red-200" },
};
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
    <section className="rounded-3xl border border-hb-sand/80 bg-white shadow-soft">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 border-b border-hb-sand/80 p-4 sm:flex-row sm:items-center sm:justify-between">
        <label className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-hb-leaf" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search card, customer or batch"
            className="hb-focus h-11 w-full rounded-xl border border-hb-sand bg-hb-fog/40 pl-9 pr-3 text-base text-hb-ink"
          />
        </label>
        <div className="flex flex-wrap gap-1.5 text-xs font-semibold">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`rounded-full px-3 py-1.5 transition ${
                filter === f ? "bg-hb-deep text-white" : "border border-hb-sand bg-white text-hb-forest hover:bg-hb-mist"
              }`}
            >
              {f === "ALL" ? `All ${cards.length}` : `${STATUS[f].label} ${count(f)}`}
            </button>
          ))}
        </div>
      </div>

      {/* Header (desktop) */}
      <div className="hidden grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_150px_200px_minmax(0,1.2fr)] items-center gap-4 bg-hb-fog/60 px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-hb-leaf lg:grid">
        <span>Card</span>
        <span>Batch</span>
        <span>Status</span>
        <span>Manager</span>
        <span className="text-right">Actions</span>
      </div>

      {list.length === 0 ? (
        <p className="px-5 py-12 text-center text-sm text-hb-leaf">
          {cards.length === 0 ? "No cards yet." : "No cards match."}
        </p>
      ) : (
        <ul className="divide-y divide-hb-sand/70 pb-1">
          {list.map((c) => (
            <li
              key={c.card_id}
              className="grid gap-2 px-4 py-3.5 sm:px-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_150px_200px_minmax(0,1.2fr)] lg:items-center lg:gap-4"
            >
              {/* Card */}
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[15px] font-bold tracking-wide text-hb-ink">{c.card_id}</span>
                  {c.code ? (
                    <span
                      title="Activation code"
                      className="rounded-md bg-hb-mist px-1.5 py-0.5 font-mono text-xs font-semibold tracking-widest text-hb-forest"
                    >
                      {c.code}
                    </span>
                  ) : null}
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 lg:hidden ${STATUS[c.status].cls}`}>
                    {STATUS[c.status].label}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-sm text-hb-leaf">{c.owner_name ?? "No customer yet"}</p>
                {isSuperAdmin && c.token ? (
                  <p className="mt-0.5 truncate font-mono text-[11px] text-hb-leaf/70">
                    {c.token} · {c.programming}
                  </p>
                ) : null}
              </div>

              {/* Batch */}
              <p className="truncate text-sm text-hb-forest">
                <span className="text-xs font-semibold text-hb-leaf lg:hidden">Batch: </span>
                {c.batch_label ?? "—"}
              </p>

              {/* Status (desktop) */}
              <span className={`hidden w-fit rounded-full px-2.5 py-1 text-xs font-semibold ring-1 lg:inline-block ${STATUS[c.status].cls}`}>
                {STATUS[c.status].label}
              </span>

              {/* Manager + actions: one row on phones, two grid columns on desktop */}
              <div className="flex flex-wrap items-center justify-between gap-2 lg:contents">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="text-xs font-semibold text-hb-leaf lg:hidden">Manager:</span>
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
