import Link from "next/link";
import { FileSpreadsheet } from "lucide-react";
import { NumberStrip, PageHeader, btnPrimary, btnSecondary } from "@/components/admin/page-header";
import { ReportFilter } from "@/components/admin/report-filter";
import { getDb } from "@/db";
import { requireAdminPage } from "@/lib/auth";
import { REPORTS, buildReports, parseRange, type ReportKey } from "@/lib/reports";

export const metadata = { title: "Reports" };
export const dynamic = "force-dynamic";

/** Tab labels: the report names, without the trailing "Report". */
const SHORT: Record<ReportKey, string> = {
  daily: "Daily Sales Summary",
  items: "Item-Wise / Product Mix",
  zreport: "Cash Reconciliation (Z-Report)",
  log: "Raw Transaction / Invoice Log",
  inventory: "Inventory & Stock Movement",
  gst: "Tax / GST Summary",
};
/** Columns that are counts, not money. */
const COUNT = /Qty|Invoices|Stock|Level|Sold|Void|Created/i;
/** Columns that should not be totalled. */
const NO_TOTAL = /Rate|Unit Price|Opening|Closing|Reorder|Expected|Actual|Variance/i;

const inr = (n: number) => n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const show = (v: unknown, header: string) =>
  typeof v === "number" ? (COUNT.test(header) ? v.toLocaleString("en-IN") : inr(v)) : v == null || v === "" ? "—" : String(v);

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string; r?: string }>;
}) {
  await requireAdminPage();
  const sp = await searchParams;
  const range = parseRange(sp.from, sp.to);
  const active = (REPORTS.find((x) => x.key === sp.r)?.key ?? "daily") as ReportKey;
  const all = await buildReports(getDb(), range);
  const sheet = all[active];
  const meta = REPORTS.find((r) => r.key === active)!;
  const q = (extra: Record<string, string>) => `?${new URLSearchParams({ from: range.from, to: range.to, ...extra })}`;

  // Headline numbers for the period (from the daily summary).
  const d = all.daily.rows;
  const sum = (i: number) => d.reduce((a, r) => a + (Number(r[i]) || 0), 0);
  const kpis = [
    ["Invoices", sum(1).toLocaleString("en-IN")],
    ["Net sales", `₹${inr(sum(4))}`],
    ["GST", `₹${inr(sum(5))}`],
    ["Collected", `₹${inr(sum(6))}`],
  ];

  // Total row for numeric columns.
  const totals = sheet.header.map((h, c) => {
    if (c === 0) return "Total";
    if (NO_TOTAL.test(h)) return null;
    const nums = sheet.rows.map((r) => r[c]).filter((v): v is number => typeof v === "number");
    return nums.length === sheet.rows.length && nums.length ? nums.reduce((a, v) => a + v, 0) : null;
  });
  const showTotals = sheet.rows.length > 1 && active !== "items" && active !== "inventory";

  const period = range.from === range.to ? range.from : `${range.from} to ${range.to}`;

  return (
    <div className="space-y-5">
      <PageHeader title="Reports" sub={`Sales, GST and stock for ${period}`}>
        <a href={`/api/admin/reports/export${q({})}`} className={`${btnPrimary} w-full sm:w-auto`}>
          <FileSpreadsheet className="h-4 w-4" /> Download all (Excel)
        </a>
      </PageHeader>

      <div className="animate-fade-up">
        <ReportFilter from={range.from} to={range.to} />
      </div>

      <NumberStrip cols="lg:grid-cols-4" items={kpis.map(([label, value]) => ({ label, value }))} />

      <section className="animate-fade-up rounded-xl border border-hb-sand/80 bg-white">
        <nav aria-label="Reports" className="overflow-x-auto px-2">
          <ul className="flex min-w-max gap-1 border-b border-hb-sand/70">
            {REPORTS.map((r) => {
              const on = r.key === active;
              return (
                <li key={r.key}>
                  <Link
                    href={q({ r: r.key })}
                    scroll={false}
                    aria-current={on ? "page" : undefined}
                    className={`hb-focus relative inline-flex items-center px-3 py-3 text-sm font-semibold transition-colors ${
                      on ? "text-hb-ink" : "text-stone-500 hover:text-hb-ink"
                    }`}
                  >
                    {SHORT[r.key]}
                    <span
                      aria-hidden
                      className={`absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-hb-forest transition-transform duration-200 ${on ? "scale-x-100" : "scale-x-0"}`}
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-hb-ink">{meta.title}</h2>
            <p className="text-xs tabular-nums text-stone-500">
              {period} · {sheet.rows.length} row{sheet.rows.length === 1 ? "" : "s"}
            </p>
          </div>
          <a href={`/api/admin/reports/export${q({ report: active })}`} className={btnSecondary}>
            <FileSpreadsheet className="h-4 w-4" /> Excel
          </a>
        </div>

        {sheet.rows.length === 0 ? (
          <div className="border-t border-hb-sand/60 px-5 py-14 text-center">
            <p className="font-medium text-hb-ink">No sales in this period</p>
            <p className="mt-1 text-sm text-stone-500">Try a wider date range</p>
          </div>
        ) : (
          <div className="overflow-x-auto border-t border-hb-sand/60">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="text-xs text-stone-500">
                <tr className="border-b border-hb-sand/60">
                  {sheet.header.map((h, c) => (
                    <th
                      key={h}
                      className={`whitespace-nowrap px-4 py-2.5 font-medium ${
                        typeof sheet.rows[0]?.[c] === "number" ? "text-right" : ""
                      }`}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-hb-sand/50">
                {sheet.rows.map((row, i) => (
                  <tr key={i} className="transition-colors hover:bg-hb-fog">
                    {row.map((v, c) => (
                      <td
                        key={c}
                        className={`whitespace-nowrap px-4 py-2.5 ${typeof v === "number" ? "text-right tabular-nums text-hb-ink" : "text-hb-ink"}`}
                      >
                        {show(v, sheet.header[c])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
              {showTotals ? (
                <tfoot className="border-t border-hb-sand bg-hb-fog/70 font-semibold text-hb-ink">
                  <tr>
                    {totals.map((v, c) => (
                      <td key={c} className={`whitespace-nowrap px-4 py-2.5 ${typeof v === "number" ? "text-right tabular-nums" : ""}`}>
                        {v === null ? "" : show(v, sheet.header[c])}
                      </td>
                    ))}
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
