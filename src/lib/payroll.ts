import { and, eq, gte, isNull, lt } from "drizzle-orm";
import type { DB } from "@/db";
import * as schema from "@/db/schema";
import { getSettings } from "@/lib/settings";

const IST = 5.5 * 3600_000;

/** "2026-12" → [start, end) as UTC ISO for that IST month. */
export function monthBounds(month: string) {
  const [y, m] = month.split("-").map(Number);
  const start = new Date(Date.UTC(y, m - 1, 1) - IST).toISOString();
  const end = new Date(Date.UTC(y, m, 1) - IST).toISOString();
  return { start, end };
}

export function currentMonth() {
  return new Date(Date.now() + IST).toISOString().slice(0, 7);
}

export function parseMonth(v?: string) {
  return v && /^\d{4}-(0[1-9]|1[0-2])$/.test(v) ? v : currentMonth();
}

export type PayrollRow = {
  manager_id: string;
  name: string;
  username: string;
  base_salary_paise: number;
  commission_per_card_paise: number;
  commission_pct_bp: number;
  cards_sold: number;
  sales_paise: number;
  cash_paise: number;
  commission_paise: number;
  total_paise: number;
  points: number;
};

/**
 * Salary + commission for every manager for one month.
 * Commission = cards sold × per-card amount + sales × % (paid orders credited to the manager).
 */
export async function buildPayroll(db: DB, month: string): Promise<PayrollRow[]> {
  const { start, end } = monthBounds(month);
  const [managers, pay, orders, s] = await Promise.all([
    db
      .select({ id: schema.profiles.user_id, name: schema.profiles.full_name, username: schema.profiles.username })
      .from(schema.profiles)
      .where(and(eq(schema.profiles.role, "manager"), isNull(schema.profiles.deleted_at)))
      .orderBy(schema.profiles.full_name),
    db.select().from(schema.managerPay),
    db
      .select({ manager_id: schema.orders.manager_id, amount: schema.orders.amount_paise, method: schema.orders.method })
      .from(schema.orders)
      .where(and(eq(schema.orders.status, "PAID"), gte(schema.orders.paid_at, start), lt(schema.orders.paid_at, end))),
    getSettings(db),
  ]);
  const payBy = new Map(pay.map((p) => [p.manager_id, p]));
  return managers.map((m) => {
    const p = payBy.get(m.id);
    const mine = orders.filter((o) => o.manager_id === m.id);
    const sales = mine.reduce((a, o) => a + o.amount, 0);
    const cash = mine.filter((o) => o.method === "CASH").reduce((a, o) => a + o.amount, 0);
    const base = p?.base_salary_paise ?? 0;
    const perCard = p?.commission_per_card_paise ?? 0;
    const pct = p?.commission_pct_bp ?? 0;
    const commission = mine.length * perCard + Math.round((sales * pct) / 10_000);
    return {
      manager_id: m.id,
      name: m.name || m.username,
      username: m.username,
      base_salary_paise: base,
      commission_per_card_paise: perCard,
      commission_pct_bp: pct,
      cards_sold: mine.length,
      sales_paise: sales,
      cash_paise: cash,
      commission_paise: commission,
      total_paise: base + commission,
      points: mine.length * s.points_per_card,
    };
  });
}
