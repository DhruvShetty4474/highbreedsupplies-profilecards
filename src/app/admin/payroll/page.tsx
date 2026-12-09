import { ManagerTabs } from "@/components/admin/manager-tabs";
import { FileSpreadsheet } from "lucide-react";
import { PayForm } from "@/components/admin/pay-form";
import { getDb } from "@/db";
import { requireAdminPage } from "@/lib/auth";
import { formatInr } from "@/lib/orders";
import { buildPayroll, parseMonth } from "@/lib/payroll";

export const metadata = { title: "Payroll" };
export const dynamic = "force-dynamic";

/** Admins + super admin: manager salary, commission and the monthly payout report. */
export default async function PayrollPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  await requireAdminPage();
  const month = parseMonth((await searchParams).month);
  const rows = await buildPayroll(getDb(), month);
  const total = rows.reduce((a, r) => a + r.total_paise, 0);

  return (
    <div className="space-y-6">
      <ManagerTabs active="payroll" />
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-hb-leaf">Admin</p>
          <h1 className="mt-1 font-display text-4xl text-hb-ink">Payroll</h1>
        </div>
        <div className="flex w-full flex-wrap items-end gap-2 sm:w-auto sm:gap-3">
          <form className="flex flex-1 items-end gap-2 sm:flex-none">
            <label className="flex-1 text-sm text-hb-forest sm:flex-none">
              <span className="mb-1 block font-semibold">Month</span>
              <input type="month" name="month" defaultValue={month} className="hb-focus h-11 w-full rounded-xl border border-hb-sand bg-white px-3 text-base" />
            </label>
            <button className="h-11 rounded-xl bg-hb-deep px-4 text-sm font-semibold text-white">Show</button>
          </form>
          <a
            href={`/api/admin/payroll/export?month=${month}`}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-hb-cta px-4 text-sm font-semibold text-hb-ink shadow-soft"
          >
            <FileSpreadsheet className="h-4 w-4" /> Excel
          </a>
        </div>
      </header>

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
        <p className="rounded-2xl border border-dashed border-hb-sand bg-white p-6 text-sm text-hb-leaf">No managers yet.</p>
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
