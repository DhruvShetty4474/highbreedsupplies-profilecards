import { and, eq, gte, lt } from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";
import type { DB } from "@/db";
import * as schema from "@/db/schema";
import { priceBreakup } from "@/lib/orders";
import { getSettings } from "@/lib/settings";
import type { Sheet } from "@/lib/xlsx";

const IST = 5.5 * 3600_000;
const SKU = "HB-CARD";
const ITEM = "HighCard NFC card";

/** "2026-12-01" (IST) → UTC ISO instant of that day's 00:00 IST. */
export function istDayStart(day: string) {
  return new Date(Date.parse(`${day}T00:00:00Z`) - IST).toISOString();
}
const istParts = (iso: string) => {
  const x = new Date(new Date(iso).getTime() + IST).toISOString();
  return { date: x.slice(0, 10), time: x.slice(11, 16) };
};
const rs = (paise: number) => Math.round(paise) / 100;

export type ReportRange = { from: string; to: string }; // inclusive IST dates, YYYY-MM-DD

export type ReportKey = "daily" | "items" | "zreport" | "log" | "inventory" | "gst";
export const REPORTS: { key: ReportKey; title: string; blurb: string }[] = [
  { key: "daily", title: "Daily Sales Summary Report", blurb: "Revenue, taxes and net sales per day" },
  { key: "items", title: "Item-Wise / Product Mix Report", blurb: "What sold and the gross profit" },
  { key: "zreport", title: "Payment & Cash Reconciliation Report (Z-Report)", blurb: "Cash vs UPI per day and counter" },
  { key: "log", title: "Raw Transaction / Invoice Log", blurb: "Every invoice, line by line" },
  { key: "inventory", title: "Inventory & Stock Movement Report", blurb: "Card stock in, sold, void and closing" },
  { key: "gst", title: "Tax / GST Summary Report", blurb: "Taxable value by invoice for filing" },
];

/** Build all six reports for the range from live data. */
export async function buildReports(db: DB, range: ReportRange): Promise<Record<ReportKey, Sheet>> {
  const start = istDayStart(range.from);
  const end = new Date(Date.parse(istDayStart(range.to)) + 24 * 3600_000).toISOString();
  const s = await getSettings(db);
  const approver = alias(schema.profiles, "approver");
  const mgr = alias(schema.profiles, "mgr");

  const orders = await db
    .select({
      o: schema.orders,
      approver: approver.full_name,
      manager: mgr.full_name,
    })
    .from(schema.orders)
    .leftJoin(approver, eq(approver.user_id, schema.orders.cash_approved_by))
    .leftJoin(mgr, eq(mgr.user_id, schema.orders.manager_id))
    .where(and(eq(schema.orders.status, "PAID"), gte(schema.orders.paid_at, start), lt(schema.orders.paid_at, end)))
    .orderBy(schema.orders.paid_at);

  const rows = orders.map(({ o, approver: ap, manager }) => {
    const b = priceBreakup(o.amount_paise, o.gst_rate_bp);
    const { date, time } = istParts(o.paid_at!);
    const half = Math.floor(b.tax / 2);
    const inter = Boolean(
      s.seller_gstin && o.customer_gstin && s.seller_gstin.slice(0, 2) !== o.customer_gstin.slice(0, 2)
    );
    return {
      o, b, date, time, half, inter,
      cashier: o.method === "CASH" ? ap || manager || "Admin" : "Online (UPI)",
      counter: manager || "No manager",
    };
  });

  // 1. Daily sales summary
  const byDay = new Map<string, typeof rows>();
  for (const r of rows) byDay.set(r.date, [...(byDay.get(r.date) ?? []), r]);
  const daily: Sheet = {
    name: "Daily Sales Summary",
    header: ["Date", "Total Invoices", "Gross Sales", "Discounts", "Net Sales", "Tax / GST", "Total Collected", "Refunds", "Final Net Revenue"],
    rows: [...byDay].map(([date, rs_]) => {
      const taxable = rs_.reduce((a, r) => a + r.b.taxable, 0);
      const tax = rs_.reduce((a, r) => a + r.b.tax, 0);
      const total = rs_.reduce((a, r) => a + r.b.total, 0);
      return [date, rs_.length, rs(taxable), 0, rs(taxable), rs(tax), rs(total), 0, rs(total)];
    }),
  };

  // 2. Item-wise
  const qty = rows.length;
  const net = rows.reduce((a, r) => a + r.b.taxable, 0);
  const cost = qty * s.card_cost_inr * 100;
  const items: Sheet = {
    name: "Item-Wise Product Mix",
    header: ["SKU / Item Code", "Item Name", "Category", "Unit Price", "Qty Sold", "Gross Amount", "Discount", "Net Amount", "Cost Price", "Gross Profit"],
    rows: qty
      ? [[SKU, ITEM, "Cards", rs(net / qty), qty, rs(net), 0, rs(net), rs(cost), rs(net - cost)]]
      : [],
  };

  // 3. Z-report: per day × counter (manager)
  const z = new Map<string, { date: string; counter: string; cash: number; upi: number }>();
  for (const r of rows) {
    const k = `${r.date}|${r.counter}`;
    const e = z.get(k) ?? { date: r.date, counter: r.counter, cash: 0, upi: 0 };
    if (r.o.method === "CASH") e.cash += r.b.total;
    else e.upi += r.b.total;
    z.set(k, e);
  }
  const zreport: Sheet = {
    name: "Z-Report",
    header: ["Date", "Shift / Counter", "Opening Cash", "Cash Sales", "Cash Refunds", "Expected Cash", "Actual Cash", "Cash Variance", "UPI / QR", "Card", "Total Digital"],
    rows: [...z.values()].map((e) => [e.date, e.counter, 0, rs(e.cash), 0, rs(e.cash), null, null, rs(e.upi), 0, rs(e.upi)]),
  };

  // 4. Raw log
  const log: Sheet = {
    name: "Transaction Log",
    header: ["Invoice No.", "Date", "Time", "Cashier", "Customer Name / Phone", "Item Name", "Qty", "Rate", "Discount", "Tax %", "Tax Amount", "Total Amount", "Payment Mode", "Status"],
    rows: rows.map((r) => [
      r.o.invoice_no, r.date, r.time, r.cashier,
      [r.o.customer_name, r.o.customer_phone].filter(Boolean).join(" / "),
      `${ITEM} (${r.o.card_id})`, 1, rs(r.b.taxable), 0, `${r.o.gst_rate_bp / 100}%`, rs(r.b.tax), rs(r.b.total),
      r.o.method === "CASH" ? "Cash" : "UPI", "Paid",
    ]),
  };

  // 5. Inventory (cards)
  const cards = await db
    .select({
      created: schema.cards.created_at,
      activated: schema.cards.activated_at,
      deleted: schema.cards.deleted_at,
      blocked: schema.cards.blocked_at,
      status: schema.cards.status,
    })
    .from(schema.cards);
  const before = (t: string | null) => Boolean(t && t < start);
  const within = (t: string | null) => Boolean(t && t >= start && t < end);
  // Void = taken out of stock without a sale: deleted, or deactivated while never sold.
  const voidAt = (c: (typeof cards)[number]) =>
    c.deleted ?? (c.status === "BLOCKED" && !c.activated ? c.blocked : null);
  const opening = cards.filter((c) => before(c.created) && !before(c.activated) && !before(voidAt(c))).length;
  const stockIn = cards.filter((c) => within(c.created)).length;
  const sold = cards.filter((c) => within(c.activated)).length;
  const voided = cards.filter((c) => within(voidAt(c)) && !within(c.activated)).length;
  const closing = opening + stockIn - sold - voided;
  const inventory: Sheet = {
    name: "Inventory",
    header: ["SKU", "Item Name", "Category", "Opening Stock", "Stock In (Purchased)", "Sold Qty", "Damaged / Void", "Closing Stock", "Reorder Level", "Stock Status"],
    rows: [[SKU, ITEM, "Cards", opening, stockIn, sold, voided, closing, s.reorder_level, closing <= s.reorder_level ? "Reorder" : "In Stock"]],
  };

  // 6. GST summary
  const rate = (r: (typeof rows)[number]) => r.o.gst_rate_bp / 100;
  const gst: Sheet = {
    name: "GST Summary",
    header: ["Date", "Invoice No.", "Customer GSTIN (if B2B)", "HSN / SAC Code", "Taxable Value", "CGST Rate", "CGST Amt", "SGST Rate", "SGST Amt", "IGST Amt", "Total Invoice Value"],
    rows: rows.map((r) => [
      r.date, r.o.invoice_no, r.o.customer_gstin || "Unregistered", s.hsn_code, rs(r.b.taxable),
      r.inter ? "0%" : `${rate(r) / 2}%`, r.inter ? 0 : rs(r.half),
      r.inter ? "0%" : `${rate(r) / 2}%`, r.inter ? 0 : rs(r.b.tax - r.half),
      r.inter ? rs(r.b.tax) : 0, rs(r.b.total),
    ]),
  };

  return { daily, items, zreport, log, inventory, gst };
}

/** Default range: this month so far (IST). */
export function defaultRange(): ReportRange {
  const now = new Date(Date.now() + IST).toISOString().slice(0, 10);
  return { from: `${now.slice(0, 8)}01`, to: now };
}

export function parseRange(from?: string, to?: string): ReportRange {
  const ok = (v?: string) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);
  const d = defaultRange();
  const f = ok(from) ?? d.from;
  const t = ok(to) ?? d.to;
  return f <= t ? { from: f, to: t } : { from: t, to: f };
}
