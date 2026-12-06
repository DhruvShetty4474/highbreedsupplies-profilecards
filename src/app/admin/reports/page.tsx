import Link from "next/link";
import { FileSpreadsheet } from "lucide-react";
import { getDb } from "@/db";
import { requireAdminPage } from "@/lib/auth";
import { REPORTS, buildReports, parseRange, type ReportKey } from "@/lib/reports";

export const metadata = { title: "Reports" };
export const dynamic = "force-dynamic";

const money = (v: unknown, header: string) =>
  typeof v === "number" && !/Qty|Invoices|Stock|Level|Sold|Void|In \(/i.test(header)
    ? v.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : v === null || v === undefined || v === ""
      ? "—"
      : String(v);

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
  const q = (extra: Record<string, string>) =>
    `?${new URLSearchParams({ from: range.from, to: range.to, ...extra })}`;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-hb-leaf">Admin</p>
          <h1 className="mt-1 font-display text-4xl text-hb-ink">Reports</h1>
        </div>
        <a
          href={`/api/admin/reports/export${q({})}`}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-hb-cta px-4 text-sm font-semibold text-hb-ink shadow-soft"
        >
          <FileSpreadsheet className="h-4 w-4" /> Download all (Excel)
        </a>
      </header>

      <form className="flex flex-wrap items-end gap-3 rounded-2xl border border-hb-sand/80 bg-white p-4 shadow-soft">
        <input type="hidden" name="r" value={active} />
        <label className="text-sm text-hb-forest">
          <span className="mb-1 block font-semibold">From</span>
          <input type="date" name="from" defaultValue={range.from} className="hb-focus h-11 rounded-xl border border-hb-sand px-3 text-base" />
        </label>
        <label className="text-sm text-hb-forest">
          <span className="mb-1 block font-semibold">To</span>
          <input type="date" name="to" defaultValue={range.to} className="hb-focus h-11 rounded-xl border border-hb-sand px-3 text-base" />
        </label>
        <button className="h-11 rounded-xl bg-hb-deep px-5 text-sm font-semibold text-white">Apply</button>
      </form>

      <nav className="flex gap-2 overflow-x-auto pb-1">
        {REPORTS.map((r) => (
          <Link
            key={r.key}
            href={q({ r: r.key })}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${
              r.key === active ? "bg-hb-deep text-white" : "border border-hb-sand bg-white text-hb-forest hover:bg-hb-mist"
            }`}
          >
            {r.title}
          </Link>
        ))}
      </nav>

      <section className="rounded-2xl border border-hb-sand/80 bg-white shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hb-sand/80 px-5 py-4">
          <div>
            <h2 className="font-display text-2xl text-hb-ink">{REPORTS.find((r) => r.key === active)!.title}</h2>
            <p className="text-sm text-hb-leaf">
              {REPORTS.find((r) => r.key === active)!.blurb} · {range.from} to {range.to}
            </p>
          </div>
          <a href={`/api/admin/reports/export${q({ report: active })}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-hb-action">
            <FileSpreadsheet className="h-4 w-4" /> Excel
          </a>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-hb-fog/70 text-[11px] uppercase tracking-[0.1em] text-hb-leaf">
              <tr>
                {sheet.header.map((h) => (
                  <th key={h} className="whitespace-nowrap px-4 py-2.5 font-semibold">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-hb-sand/70">
              {sheet.rows.length === 0 ? (
                <tr>
                  <td colSpan={sheet.header.length} className="px-4 py-10 text-center text-hb-leaf">
                    No data for this period.
                  </td>
                </tr>
              ) : (
                sheet.rows.map((row, i) => (
                  <tr key={i}>
                    {row.map((v, c) => (
                      <td key={c} className={`whitespace-nowrap px-4 py-2.5 ${typeof v === "number" ? "text-right tabular-nums" : ""}`}>
                        {money(v, sheet.header[c])}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
