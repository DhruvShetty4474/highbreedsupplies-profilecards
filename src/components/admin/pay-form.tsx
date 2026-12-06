"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

/** Inline editor for one manager's salary + commission (super admin). */
export function PayForm({
  managerId,
  base,
  perCard,
  pct,
}: {
  managerId: string;
  base: number;
  perCard: number;
  pct: number;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setPending(true);
    setMsg(null);
    const res = await fetch(`/api/admin/payroll/${managerId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        base_salary_inr: f.get("base"),
        commission_per_card_inr: f.get("perCard"),
        commission_pct: f.get("pct"),
      }),
    });
    setPending(false);
    const j = await res.json().catch(() => ({}));
    setMsg(res.ok ? "Saved" : j.error || "Could not save");
    if (res.ok) router.refresh();
  }

  const input = "hb-focus h-10 w-full rounded-xl border border-hb-sand bg-white px-3 text-base text-hb-ink";
  return (
    <form onSubmit={save} className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
      <label className="text-xs font-semibold text-hb-leaf">
        Salary / month (₹)
        <input name="base" type="number" min={0} step="1" defaultValue={base / 100} className={input} />
      </label>
      <label className="text-xs font-semibold text-hb-leaf">
        Per card (₹)
        <input name="perCard" type="number" min={0} step="0.01" defaultValue={perCard / 100} className={input} />
      </label>
      <label className="text-xs font-semibold text-hb-leaf">
        Commission %
        <input name="pct" type="number" min={0} max={100} step="0.01" defaultValue={pct / 100} className={input} />
      </label>
      <div className="flex items-center gap-2">
        <button disabled={pending} className="h-10 rounded-xl bg-hb-deep px-4 text-sm font-semibold text-white disabled:opacity-50">
          {pending ? "…" : "Save"}
        </button>
        {msg ? <span className="text-xs text-hb-action">{msg}</span> : null}
      </div>
    </form>
  );
}
