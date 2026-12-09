"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { cn } from "@/lib/utils";

type Option = { user_id: string; full_name: string; username: string };

const PRESETS = [
  { v: "", label: "This month" },
  { v: "last-month", label: "Last month" },
  { v: "30d", label: "Last 30 days" },
  { v: "custom", label: "Custom…" },
];

const field =
  "hb-focus h-10 w-full rounded-xl border border-hb-sand bg-white px-3 text-sm text-hb-ink sm:w-auto";

/** Manager + date range, kept in the URL so every tab shares it. */
export function HubFilter({ managers }: { managers: Option[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  const r = params.get("r") ?? "";
  const [custom, setCustom] = useState(r === "custom");
  const [from, setFrom] = useState(params.get("from") ?? "");
  const [to, setTo] = useState(params.get("to") ?? "");

  function go(next: Record<string, string>) {
    const p = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(next)) {
      if (v) p.set(k, v);
      else p.delete(k);
    }
    start(() => router.replace(p.size ? `${pathname}?${p}` : pathname, { scroll: false }));
  }

  return (
    <div className={cn("flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center", pending && "opacity-70")} aria-busy={pending}>
      <label className="sr-only" htmlFor="hub-m">Manager</label>
      <select id="hub-m" className={field} value={params.get("m") ?? ""} onChange={(e) => go({ m: e.target.value })}>
        <option value="">All managers</option>
        <option value="none">No manager</option>
        {managers.map((m) => (
          <option key={m.user_id} value={m.user_id}>{m.full_name || m.username}</option>
        ))}
      </select>
      <label className="sr-only" htmlFor="hub-r">Date range</label>
      <select
        id="hub-r"
        className={field}
        value={custom ? "custom" : r}
        onChange={(e) => {
          const v = e.target.value;
          setCustom(v === "custom");
          if (v !== "custom") go({ r: v, from: "", to: "" });
        }}
      >
        {PRESETS.map((p) => <option key={p.v} value={p.v}>{p.label}</option>)}
      </select>
      {custom ? (
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (from && to) go({ r: "custom", from, to });
          }}
        >
          <input type="date" aria-label="From" className={field} value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} required />
          <span className="text-hb-leaf">–</span>
          <input type="date" aria-label="To" className={field} value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} required />
          <button className="hb-focus h-10 shrink-0 rounded-xl bg-hb-deep px-4 text-sm font-semibold text-white">Apply</button>
        </form>
      ) : null}
    </div>
  );
}
