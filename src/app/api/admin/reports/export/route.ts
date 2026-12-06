import { getDb } from "@/db";
import { errorResponse } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { REPORTS, buildReports, parseRange, type ReportKey } from "@/lib/reports";
import { buildXlsx } from "@/lib/xlsx";

/** Excel download: all six reports as sheets, or one with ?report=<key>. */
export async function GET(request: Request) {
  try {
    await requireAdmin();
    const url = new URL(request.url);
    const range = parseRange(url.searchParams.get("from") ?? undefined, url.searchParams.get("to") ?? undefined);
    const all = await buildReports(getDb(), range);
    const one = url.searchParams.get("report") as ReportKey | null;
    const keys = one && one in all ? [one] : REPORTS.map((r) => r.key);
    const bytes = buildXlsx(keys.map((k) => all[k]));
    const name = `highfis-${one ?? "reports"}-${range.from}_to_${range.to}.xlsx`;
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${name}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (err) {
    return errorResponse(err);
  }
}
