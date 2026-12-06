import { getDb } from "@/db";
import { errorResponse } from "@/lib/api";
import { requireSuperAdmin } from "@/lib/auth";
import { buildPayroll, parseMonth } from "@/lib/payroll";
import { buildXlsx } from "@/lib/xlsx";

const rs = (p: number) => p / 100;

/** Super admin: payroll for a month as Excel. */
export async function GET(request: Request) {
  try {
    await requireSuperAdmin();
    const month = parseMonth(new URL(request.url).searchParams.get("month") ?? undefined);
    const rows = await buildPayroll(getDb(), month);
    const bytes = buildXlsx([
      {
        name: `Payroll ${month}`,
        header: ["Month", "Manager", "Username", "Cards Sold", "Sales (₹)", "Cash Collected (₹)", "Base Salary (₹)", "Commission / Card (₹)", "Commission %", "Commission (₹)", "Total Payout (₹)", "Incentive Points"],
        rows: rows.map((r) => [
          month, r.name, r.username, r.cards_sold, rs(r.sales_paise), rs(r.cash_paise), rs(r.base_salary_paise),
          rs(r.commission_per_card_paise), r.commission_pct_bp / 100, rs(r.commission_paise), rs(r.total_paise), r.points,
        ]),
      },
    ]);
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="highfis-payroll-${month}.xlsx"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (err) {
    return errorResponse(err);
  }
}
