import Link from "next/link";
import { Boxes, CalendarRange, FileSpreadsheet, Landmark, ListOrdered, Package, Wallet } from "lucide-react";
import { ReportFilter } from "@/components/admin/report-filter";
import { getDb } from "@/db";
import { requireAdminPage } from "@/lib/auth";
import { REPORTS, buildReports, parseRange, type ReportKey } from "@/lib/reports";

export const metadata = { title: "Reports" };
export const dynamic = "force-dynamic";

const ICON: Record<ReportKey, typeof Boxes> = {
  daily: CalendarRange,
  items: Package,
  zreport: Wallet,
  log: ListOrdered,
  inventory: Boxes,
  gst: Landmark,
};
const SHORT: Record<ReportKey, string> = {
  daily: "Daily sales",
  items: "Product mix",
  zreport: "Cash & UPI (Z-report)",
  log: "Invoice log",
  inventory: "Stock movement",
  gst: "GST summary",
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

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-hb-leaf">Admin</p>
          <h1 className="mt-1 font-display text-4xl text-hb-ink">Reports</h1>
        </div>
        <a
          href={`/api/admin/reports/export${q({})}`}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-hb-cta px-4 text-sm font-semibold text-hb-ink shadow-soft sm:w-auto"
        >
          <FileSpreadsheet className="h-4 w-4" /> Download all (Excel)
        </a>
      </header>

      <ReportFilter from={range.from} to={range.to} />

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map(([l, v]) => (
          <div key={l} className="rounded-2xl border border-hb-sand/80 bg-white px-4 py-3 shadow-soft">
            <p className="text-xs text-hb-leaf">{l}</p>
            <p className="mt-1 font-display text-2xl text-hb-ink sm:text-3xl">{v}</p>
          </div>
        ))}
      </section>

      <nav className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6" aria-label="Reports">
        {REPORTS.map((r) => {
          const Icon = ICON[r.key];
          const on = r.key === active;
          return (
            <Link
              key={r.key}
              href={q({ r: r.key })}
              aria-current={on ? "page" : undefined}
              className={`flex items-center gap-2.5 rounded-2xl border px-3 py-3 text-sm font-semibold transition ${
                on
                  ? "border-hb-deep bg-hb-deep text-white shadow-soft"
                  : "border-hb-sand/80 bg-white text-hb-forest hover:border-hb-leaf/40 hover:bg-hb-mist/60"
              }`}
            >
              <Icon className={`h-4 w-4 shrink-0 ${on ? "text-hb-goldSoft" : "text-hb-leaf"}`} />
              <span className="leading-tight">{SHORT[r.key]}</span>
            </Link>
          );
        })}
      </nav>

      <section className="rounded-2xl border border-hb-sand/80 bg-white shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hb-sand/80 px-5 py-4">
          <div>
            <h2 className="font-display text-2xl text-hb-ink">{meta.title}</h2>
            <p className="text-sm text-hb-leaf">
              {range.from === range.to ? range.from : `${range.from} → ${range.to}`} · {sheet.rows.length} row
              {sheet.rows.length === 1 ? "" : "s"}
            </p>
          </div>
          <a
            href={`/api/admin/reports/export${q({ report: active })}`}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-hb-sand px-3 text-sm font-semibold text-hb-forest hover:bg-hb-mist"
          >
            <FileSpreadsheet className="h-4 w-4" /> Excel
          </a>
        </div>

        {sheet.rows.length === 0 ? (
          <div className="px-5 py-14 text-center">
            <p className="font-semibold text-hb-ink">No sales in this period</p>
            <p className="mt-1 text-sm text-hb-leaf">Try a wider date range.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-hb-fog/70 text-[11px] uppercase tracking-[0.08em] text-hb-leaf">
                <tr>
                  {sheet.header.map((h, c) => (
                    <th
                      key={h}
                      className={`whitespace-nowrap px-4 py-3 font-semibold ${
                        typeof sheet.rows[0]?.[c] === "number" ? "text-right" : ""
                      }`}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-hb-sand/60">
                {sheet.rows.map((row, i) => (
                  <tr key={i} className="hover:bg-hb-fog/50">
                    {row.map((v, c) => (
                      <td
                        key={c}
                        className={`whitespace-nowrap px-4 py-3 ${typeof v === "number" ? "text-right tabular-nums" : "text-hb-ink"}`}
                      >
                        {show(v, sheet.header[c])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
              {showTotals ? (
                <tfoot className="border-t-2 border-hb-sand bg-hb-fog/70 font-semibold">
                  <tr>
                    {totals.map((v, c) => (
                      <td key={c} className={`whitespace-nowrap px-4 py-3 ${typeof v === "number" ? "text-right tabular-nums" : ""}`}>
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
