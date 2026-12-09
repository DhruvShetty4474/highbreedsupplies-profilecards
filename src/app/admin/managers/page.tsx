import { and, count, eq, gte, isNull, lt, sql, sum } from "drizzle-orm";
import Link from "next/link";
import { ChevronRight, UserRound } from "lucide-react";
import { RemoveManagerButton } from "@/components/admin/managers-manager";
import { CountUp } from "@/components/admin/count-up";
import { getDb, schema } from "@/db";
import { requireAdminPage } from "@/lib/auth";
import { fetchManagers } from "@/lib/data";
import { parseRange } from "@/lib/date-range";
import { formatInr } from "@/lib/orders";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Managers" };

type Q = Record<string, string | undefined>;

/** Keep the date range, change only the manager. */
function withManager(q: Q, m: string) {
  const p = new URLSearchParams();
  for (const k of ["r", "from", "to"]) if (q[k]) p.set(k, q[k]!);
  if (m) p.set("m", m);
  return p.size ? `?${p}` : "";
}

export default async function ManagersOverviewPage({ searchParams }: { searchParams: Promise<Q> }) {
  await requireAdminPage();
  const q = await searchParams;
  const range = parseRange(q);
  const db = getDb();
  const o = schema.orders;

  const [managers, cardRows, custRows, paidRows, cashRows, settings] = await Promise.all([
    fetchManagers(),
    db.select({ id: schema.cards.manager_id, n: count() }).from(schema.cards)
      .where(isNull(schema.cards.deleted_at)).groupBy(schema.cards.manager_id),
    db.select({ id: schema.profiles.referred_by, n: count() }).from(schema.profiles)
      .where(and(eq(schema.profiles.role, "client"), isNull(schema.profiles.deleted_at)))
      .groupBy(schema.profiles.referred_by),
    db.select({
        id: o.manager_id,
        n: count(),
        total: sum(o.amount_paise),
        cash: sql<number>`coalesce(sum(case when ${o.method} = 'CASH' then ${o.amount_paise} else 0 end), 0)`,
      })
      .from(o)
      .where(and(eq(o.status, "PAID"), gte(o.paid_at, range.from), lt(o.paid_at, range.to)))
      .groupBy(o.manager_id),
    db.select({ id: o.manager_id, n: count() }).from(o)
      .where(and(eq(o.status, "PENDING"), eq(o.method, "CASH")))
      .groupBy(o.manager_id),
    getSettings(db),
  ]);

  const key = (id: string | null) => id ?? "none";
  const by = <T extends { id: string | null }>(rows: T[]) => new Map(rows.map((r) => [key(r.id), r]));
  const cards = by(cardRows), custs = by(custRows), paid = by(paidRows), cash = by(cashRows);
  const ppc = settings.points_per_card;

  const all = [
    ...managers.map((m) => ({ id: m.user_id, name: m.full_name || m.username, username: m.username as string | null })),
    { id: "none", name: "No manager", username: null as string | null },
  ].map((m) => {
    const p = paid.get(m.id);
    return {
      ...m,
      cards: cards.get(m.id)?.n ?? 0,
      customers: custs.get(m.id)?.n ?? 0,
      sold: p?.n ?? 0,
      sales: Number(p?.total ?? 0),
      cash: Number(p?.cash ?? 0),
      waiting: cash.get(m.id)?.n ?? 0,
    };
  });
  const list = q.m ? all.filter((m) => m.id === q.m) : all;
  const tot = (k: "sold" | "sales" | "waiting") => list.reduce((a, m) => a + m[k], 0);
  const kpis = [
    { label: "Sales", value: formatInr(tot("sales")), sub: range.label },
    { label: "Cards sold", value: <CountUp value={tot("sold")} />, sub: `${tot("sold") * ppc} points` },
    { label: "Cash waiting", value: <CountUp value={tot("waiting")} />, sub: tot("waiting") ? "needs approval" : "all clear", href: `/admin/managers/payments${withManager(q, q.m ?? "")}`, alert: tot("waiting") > 0 },
    { label: "Customers", value: <CountUp value={list.reduce((a, m) => a + m.customers, 0)} />, sub: "referred, all time" },
  ];

  return (
    <div className="space-y-6">
      <section aria-label="Totals" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map((k, i) => {
          const inner = (
            <>
              <p className="text-xs font-semibold text-hb-leaf">{k.label}</p>
              <p className="mt-1 truncate font-display text-2xl text-hb-ink sm:text-3xl">{k.value}</p>
              <p className={`mt-1 truncate text-xs ${k.alert ? "font-semibold text-hb-danger" : "text-hb-leaf"}`}>{k.sub}</p>
            </>
          );
          const cls = "block animate-fade-up rounded-2xl border bg-white p-4 shadow-soft sm:p-5 " + (k.alert ? "border-hb-danger/30" : "border-hb-sand/80");
          return k.href ? (
            <Link key={k.label} href={k.href} style={{ animationDelay: `${i * 40}ms` }} className={`hb-focus ${cls} transition hover:-translate-y-0.5 hover:shadow-lift`}>{inner}</Link>
          ) : (
            <div key={k.label} style={{ animationDelay: `${i * 40}ms` }} className={cls}>{inner}</div>
          );
        })}
      </section>

      {managers.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-hb-sand bg-white p-6 text-sm text-hb-leaf">
          No managers yet. Use <b>Add manager</b> to create the first one.
        </p>
      ) : null}

      <section aria-labelledby="mgr-list">
        <div className="mb-3 flex items-baseline justify-between gap-2">
          <h2 id="mgr-list" className="text-sm font-semibold text-hb-forest">
            {q.m ? "Selected manager" : "All managers"}
          </h2>
          {q.m ? (
            <Link href={`/admin/managers${withManager(q, "")}`} className="hb-focus rounded text-sm font-semibold text-hb-forest underline-offset-4 hover:underline">Show all managers</Link>
          ) : (
            <p className="text-xs text-hb-leaf">Tap a manager to filter every tab</p>
          )}
        </div>

        {/* Phones: cards */}
        <ul className="space-y-3 md:hidden">
          {list.map((m) => (
            <li key={m.id} className="rounded-2xl border border-hb-sand/80 bg-white shadow-soft">
              <Link href={`/admin/managers${withManager(q, m.id)}`} className="hb-focus flex items-center gap-3 rounded-2xl p-4 transition-colors active:bg-hb-fog">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold text-hb-ink">{m.name}</span>
                  <span className="block text-xs text-hb-leaf">
                    {m.sold} sold · {formatInr(m.sales)} · {m.cards} cards
                  </span>
                </span>
                {m.waiting ? (
                  <span className="rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-700 ring-1 ring-red-200">{m.waiting} cash</span>
                ) : null}
                <ChevronRight className="h-4 w-4 text-hb-leaf/60" />
              </Link>
            </li>
          ))}
        </ul>

        <div className="hidden overflow-x-auto rounded-2xl border border-hb-sand/80 bg-white shadow-soft md:block">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-hb-sand/70 text-xs text-hb-leaf">
              <tr>
                <th className="px-5 py-3 font-semibold">Manager</th>
                <th className="px-3 py-3 text-right font-semibold">Sold</th>
                <th className="px-3 py-3 text-right font-semibold">Sales</th>
                <th className="px-3 py-3 text-right font-semibold">Cash</th>
                <th className="px-3 py-3 text-right font-semibold">Cash waiting</th>
                <th className="px-3 py-3 text-right font-semibold">Cards</th>
                <th className="px-3 py-3 text-right font-semibold">Customers</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-hb-sand/70 tabular-nums">
              {list.map((m) => (
                <tr key={m.id} className="group transition-colors hover:bg-hb-fog">
                  <td className="px-5 py-3">
                    <Link href={`/admin/managers${withManager(q, m.id)}`} className="hb-focus rounded font-semibold text-hb-ink underline-offset-4 hover:underline">
                      {m.name}
                    </Link>
                    {m.username ? <span className="block text-xs text-hb-leaf">@{m.username}</span> : null}
                  </td>
                  <td className="px-3 py-3 text-right">{m.sold}</td>
                  <td className="px-3 py-3 text-right font-semibold text-hb-ink">{formatInr(m.sales)}</td>
                  <td className="px-3 py-3 text-right">{formatInr(m.cash)}</td>
                  <td className={`px-3 py-3 text-right ${m.waiting ? "font-semibold text-hb-danger" : ""}`}>{m.waiting}</td>
                  <td className="px-3 py-3 text-right">{m.cards}</td>
                  <td className="px-3 py-3 text-right">{m.customers}</td>
                  <td className="px-4 py-2 text-right">
                    {m.id !== "none" ? (
                      <span className="inline-flex items-center gap-1 opacity-70 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
                        <Link
                          href={`/admin/customers/${m.id}`}
                          title={`Open ${m.name}'s profile`}
                          aria-label={`Open ${m.name}'s profile`}
                          className="hb-focus grid h-8 w-8 place-items-center rounded-lg text-hb-leaf transition-colors hover:bg-white hover:text-hb-forest hover:shadow-sm"
                        >
                          <UserRound className="h-4 w-4" />
                        </Link>
                        <RemoveManagerButton userId={m.id} name={m.name} compact />
                      </span>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {q.m && q.m !== "none" ? (
          <div className="mt-3 flex flex-wrap gap-2">
            <Link
              href={`/admin/customers/${q.m}`}
              className="hb-focus inline-flex h-9 items-center gap-1.5 rounded-lg border border-hb-sand bg-white px-3 text-xs font-semibold text-hb-forest transition-colors hover:border-hb-leaf/40"
            >
              <UserRound className="h-4 w-4" /> Open profile
            </Link>
            <RemoveManagerButton userId={q.m} name={list[0]?.name ?? "manager"} />
          </div>
        ) : null}
      </section>
    </div>
  );
}
