import { FileSpreadsheet } from "lucide-react";
import { PayForm } from "@/components/admin/pay-form";
import { getDb } from "@/db";
import { formatInr } from "@/lib/orders";
import { buildPayroll } from "@/lib/payroll";
import { parseRange, rangeMonth } from "@/lib/date-range";

export const metadata = { title: "Managers · Payroll" };

/** Salary + commission for the month the date range starts in; all managers or the one picked. */
export default async function HubPayrollPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const q = await searchParams;
  const range = parseRange(q);
  const month = rangeMonth(range);
  const all = await buildPayroll(getDb(), month);
  const rows = q.m ? all.filter((r) => r.manager_id === q.m) : all;
  const total = rows.reduce((a, r) => a + r.total_paise, 0);
  const monthLabel = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric" }).format(new Date(`${month}-15T00:00:00Z`));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-hb-leaf">
          Payroll for <b className="text-hb-ink">{monthLabel}</b>
          {range.preset === "all" ? " (this month; pick a date range to see another month)" : " (the month your date range starts in)"}
        </p>
        <a
          href={`/api/admin/payroll/export?month=${month}`}
          className="hb-focus inline-flex h-10 items-center gap-2 rounded-xl border border-hb-sand bg-white px-4 text-sm font-semibold text-hb-forest transition hover:border-hb-leaf/50"
        >
          <FileSpreadsheet className="h-4 w-4" /> Export Excel
        </a>
      </div>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ["Managers", String(rows.length)],
          ["Cards sold", String(rows.reduce((a, r) => a + r.cards_sold, 0))],
          ["Sales", formatInr(rows.reduce((a, r) => a + r.sales_paise, 0))],
          ["Total payout", formatInr(total)],
        ].map(([l, v]) => (
          <div key={l} className="rounded-2xl border border-hb-sand/80 bg-white px-4 py-3 shadow-soft">
            <p className="text-xs text-hb-leaf">{l}</p>
            <p className="mt-1 font-display text-3xl text-hb-ink">{v}</p>
          </div>
        ))}
      </section>

      {rows.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-hb-sand bg-white p-6 text-sm text-hb-leaf">{q.m ? "No payroll for this manager." : "No managers yet."}</p>
      ) : (
        <ul className="space-y-4">
          {rows.map((r) => (
            <li key={r.manager_id} className="rounded-2xl border border-hb-sand/80 bg-white p-5 shadow-soft">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="font-semibold text-hb-ink">{r.name}</p>
                  <p className="text-xs text-hb-leaf">@{r.username}</p>
                </div>
                <dl className="grid w-full grid-cols-2 gap-x-6 gap-y-2 text-sm sm:w-auto sm:grid-cols-5">
                  {[
                    ["Cards sold", String(r.cards_sold)],
                    ["Sales", formatInr(r.sales_paise)],
                    ["Commission", formatInr(r.commission_paise)],
                    ["Salary", formatInr(r.base_salary_paise)],
                    ["Payout", formatInr(r.total_paise)],
                  ].map(([l, v]) => (
                    <div key={l} className="sm:text-right">
                      <dt className="text-[11px] uppercase tracking-[0.1em] text-hb-leaf">{l}</dt>
                      <dd className={`font-semibold tabular-nums ${l === "Payout" ? "text-hb-action" : "text-hb-ink"}`}>{v}</dd>
                    </div>
                  ))}
                </dl>
              </div>
              <div className="mt-4 border-t border-hb-sand/70 pt-4">
                <PayForm
                  managerId={r.manager_id}
                  base={r.base_salary_paise}
                  perCard={r.commission_per_card_paise}
                  pct={r.commission_pct_bp}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
