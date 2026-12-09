"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { cn } from "@/lib/utils";
import { CalendarDays, ChevronDown, Users } from "lucide-react";

type Option = { user_id: string; full_name: string; username: string };

const PRESETS = [
  { v: "", label: "All time" },
  { v: "this-month", label: "This month" },
  { v: "last-month", label: "Last month" },
  { v: "30d", label: "Last 30 days" },
  { v: "custom", label: "Custom…" },
];

const field =
  "hb-focus h-10 w-full rounded-xl border border-hb-sand bg-white px-3 text-sm text-hb-ink shadow-sm transition-colors hover:border-hb-leaf/40 sm:w-auto";

/** Native <select> (keeps mobile pickers + a11y), styled: leading icon, custom chevron. */
function Select({ icon: Icon, className, ...p }: React.SelectHTMLAttributes<HTMLSelectElement> & { icon: typeof Users }) {
  return (
    <span className="relative block w-full sm:w-auto">
      <Icon aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-hb-leaf" />
      <select
        {...p}
        className={cn(
          "hb-focus h-10 w-full cursor-pointer appearance-none rounded-xl border border-hb-sand bg-white pl-9 pr-9 text-sm font-medium text-hb-ink shadow-sm transition-colors hover:border-hb-leaf/40 sm:min-w-[11rem]",
          className
        )}
      />
      <ChevronDown aria-hidden className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-hb-leaf" />
    </span>
  );
}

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
      <Select id="hub-m" icon={Users} value={params.get("m") ?? ""} onChange={(e) => go({ m: e.target.value })}>
        <option value="">All managers</option>
        <option value="none">No manager</option>
        {managers.map((m) => (
          <option key={m.user_id} value={m.user_id}>{m.full_name || m.username}</option>
        ))}
      </Select>
      <label className="sr-only" htmlFor="hub-r">Date range</label>
      <Select
        id="hub-r"
        icon={CalendarDays}
        value={custom ? "custom" : r}
        onChange={(e) => {
          const v = e.target.value;
          setCustom(v === "custom");
          if (v !== "custom") go({ r: v, from: "", to: "" });
        }}
      >
        {PRESETS.map((p) => <option key={p.v} value={p.v}>{p.label}</option>)}
      </Select>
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
