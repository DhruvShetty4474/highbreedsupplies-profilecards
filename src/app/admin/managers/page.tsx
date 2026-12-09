import { ManagerTabs } from "@/components/admin/manager-tabs";
import { and, count, eq, gte, isNull, sql, sum } from "drizzle-orm";
import { getSettings } from "@/lib/settings";
import { istMonthStart } from "@/lib/orders";
import Link from "next/link";
import { getDb, schema } from "@/db";
import { requireAdminPage } from "@/lib/auth";
import { fetchManagers } from "@/lib/data";
import { formatInr } from "@/lib/orders";
import { AddManagerForm, RemoveManagerButton } from "@/components/admin/managers-manager";

export const metadata = { title: "Managers" };
export const dynamic = "force-dynamic";

/** Admin overview: every manager's cards, customers and money at a glance. */
export default async function AdminManagersPage() {
  const me = await requireAdminPage();
  const db = getDb();
  const monthStart = istMonthStart();
  const [managers, cardRows, custRows, paidRows, cashRows, monthRows, settings] = await Promise.all([
    fetchManagers(),
    db
      .select({ id: schema.cards.manager_id, n: count() })
      .from(schema.cards)
      .where(isNull(schema.cards.deleted_at))
      .groupBy(schema.cards.manager_id),
    db
      .select({ id: schema.profiles.referred_by, n: count() })
      .from(schema.profiles)
      .where(and(eq(schema.profiles.role, "client"), isNull(schema.profiles.deleted_at)))
      .groupBy(schema.profiles.referred_by),
    db
      .select({
        id: schema.orders.manager_id,
        n: count(),
        total: sum(schema.orders.amount_paise),
        cash: sql<number>`coalesce(sum(case when ${schema.orders.method} = 'CASH' then ${schema.orders.amount_paise} else 0 end), 0)`,
      })
      .from(schema.orders)
      .where(eq(schema.orders.status, "PAID"))
      .groupBy(schema.orders.manager_id),
    db
      .select({ id: schema.orders.manager_id, n: count() })
      .from(schema.orders)
      .where(and(eq(schema.orders.status, "PENDING"), eq(schema.orders.method, "CASH")))
      .groupBy(schema.orders.manager_id),
    db
      .select({ id: schema.orders.manager_id, n: count() })
      .from(schema.orders)
      .where(and(eq(schema.orders.status, "PAID"), gte(schema.orders.paid_at, monthStart)))
      .groupBy(schema.orders.manager_id),
    getSettings(db),
  ]);

  const key = (id: string | null) => id ?? "none";
  const by = <T extends { id: string | null }>(rows: T[]) => new Map(rows.map((r) => [key(r.id), r]));
  const cards = by(cardRows);
  const custs = by(custRows);
  const paid = by(paidRows);
  const cash = by(cashRows);
  const month = by(monthRows);
  const ppc = settings.points_per_card;

  const list = [
    ...managers.map((m) => ({ id: m.user_id, name: m.full_name || m.username, username: m.username })),
    { id: "none", name: "No manager", username: null as string | null },
  ];

  return (
    <div>
      <ManagerTabs active="managers" />
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-hb-leaf">Admin</p>
          <h1 className="mt-1 font-display text-4xl text-hb-ink">Managers</h1>
          {me.role === "superadmin" ? (
            <p className="mt-2 max-w-2xl text-sm text-hb-leaf">
              Points = cards sold × points per card (Settings).
            </p>
          ) : null}
        </div>
      <div className="flex flex-wrap gap-2 text-sm">
        <Link href="/manager" className="rounded-xl bg-hb-cta px-4 py-2 font-semibold text-hb-ink">
          All payments →
        </Link>
        <Link href="/manager/customers" className="rounded-xl border border-hb-sand bg-white px-4 py-2 font-semibold text-hb-forest">
          All customers →
        </Link>
      </div>
      </header>

      <section className="mt-8">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-[0.14em] text-hb-leaf">Create manager</h2>
        <AddManagerForm />
      </section>

      {managers.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-dashed border-hb-sand bg-white p-6 text-sm text-hb-leaf">
          No managers yet.
        </p>
      ) : null}

      <h2 className="mb-3 mt-10 text-sm font-semibold uppercase tracking-[0.14em] text-hb-leaf">All managers</h2>
      {/* Phones: one card per manager */}
      <ul className="space-y-3 md:hidden">
        {list.map((m) => {
          const p = paid.get(m.id);
          const waiting = cash.get(m.id)?.n ?? 0;
          const stats: [string, string][] = [
            ["Cards", String(cards.get(m.id)?.n ?? 0)],
            ["Customers", String(custs.get(m.id)?.n ?? 0)],
            ["Paid orders", String(p?.n ?? 0)],
            ["Collected", formatInr(Number(p?.total ?? 0))],
            ["Cash", formatInr(Number(p?.cash ?? 0))],
            ["Cash to approve", String(waiting)],
            ["Sold this month", String(month.get(m.id)?.n ?? 0)],
            ["Points (month / total)", m.id === "none" ? "—" : `${(month.get(m.id)?.n ?? 0) * ppc} / ${(p?.n ?? 0) * ppc}`],
          ];
          return (
            <li key={m.id} className="rounded-2xl border border-hb-sand/80 bg-white p-4 shadow-soft">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-hb-ink">{m.name}</p>
                  {m.username ? <p className="text-xs text-hb-leaf">@{m.username}</p> : null}
                </div>
                {waiting ? (
                  <span className="shrink-0 rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-700 ring-1 ring-red-200">
                    {waiting} cash to approve
                  </span>
                ) : null}
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                {stats.map(([l, v]) => (
                  <div key={l}>
                    <dt className="text-[11px] text-hb-leaf">{l}</dt>
                    <dd className="font-semibold tabular-nums text-hb-ink">{v}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-t border-hb-sand/70 pt-3 text-xs font-semibold">
                <Link href={`/manager?m=${m.id}`} className="text-hb-action">Payments</Link>
                <Link href={`/manager/customers?m=${m.id}`} className="text-hb-action">Customers</Link>
                {m.id !== "none" ? (
                  <>
                    <Link href={`/admin/customers/${m.id}`} className="text-hb-action">Profile</Link>
                    <RemoveManagerButton userId={m.id} name={m.name} />
                  </>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>

      <div className="hidden overflow-x-auto rounded-2xl border border-hb-sand/80 bg-white p-5 shadow-soft md:block">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="text-xs uppercase tracking-[0.1em] text-hb-leaf">
            <tr>
              <th className="py-2">Manager</th>
              <th className="py-2 text-right">Cards</th>
              <th className="py-2 text-right">Customers</th>
              <th className="py-2 text-right">Paid orders</th>
              <th className="py-2 text-right">Collected</th>
              <th className="py-2 text-right">Cash</th>
              <th className="py-2 text-right">Cash to approve</th>
              <th className="py-2 text-right">Sold this month</th>
              <th className="py-2 text-right">Points (month / total)</th>
              <th className="py-2" />
            </tr>
          </thead>
          <tbody className="divide-y divide-hb-sand/70">
            {list.map((m) => {
              const p = paid.get(m.id);
              const waiting = cash.get(m.id)?.n ?? 0;
              return (
                <tr key={m.id}>
                  <td className="py-3">
                    <p className="font-semibold text-hb-ink">{m.name}</p>
                    {m.username ? <p className="text-xs text-hb-leaf">@{m.username}</p> : null}
                  </td>
                  <td className="py-3 text-right">{cards.get(m.id)?.n ?? 0}</td>
                  <td className="py-3 text-right">{custs.get(m.id)?.n ?? 0}</td>
                  <td className="py-3 text-right">{p?.n ?? 0}</td>
                  <td className="py-3 text-right">{formatInr(Number(p?.total ?? 0))}</td>
                  <td className="py-3 text-right">{formatInr(Number(p?.cash ?? 0))}</td>
                  <td className={`py-3 text-right ${waiting ? "font-semibold text-hb-danger" : ""}`}>{waiting}</td>
                  <td className="py-3 text-right">{month.get(m.id)?.n ?? 0}</td>
                  <td className="py-3 text-right font-semibold text-hb-ink">
                    {m.id === "none" ? "—" : `${(month.get(m.id)?.n ?? 0) * ppc} / ${(p?.n ?? 0) * ppc}`}
                  </td>
                  <td className="py-3 text-right text-xs font-semibold">
                    <Link href={`/manager?m=${m.id}`} className="text-hb-action">Payments</Link>
                    {" · "}
                    <Link href={`/manager/customers?m=${m.id}`} className="text-hb-action">Customers</Link>
                    {m.id !== "none" ? (
                      <>
                        {" · "}
                        <Link href={`/admin/customers/${m.id}`} className="text-hb-action">Profile</Link>
                        {" · "}
                        <RemoveManagerButton userId={m.id} name={m.name} />
                      </>
                    ) : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
