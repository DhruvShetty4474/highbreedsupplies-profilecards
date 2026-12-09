import { CashApproveButton } from "@/components/manager/cash-approve-button";
import { Badge } from "@/components/ui/badge";
import { getDb, schema } from "@/db";
import { and, count, eq, isNull } from "drizzle-orm";
import { fetchOrdersForManager, formatInr, istMonthStart } from "@/lib/orders";
import { getSettings } from "@/lib/settings";
import { releaseExpiredReservations } from "@/lib/cards";
import Link from "next/link";
import { AdminActivateButton } from "@/components/admin/admin-activate-button";

function when(iso: string | null) {
  return iso
    ? new Date(iso).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Asia/Kolkata",
      })
    : "—";
}

type Props = {
  /** Admin viewer: shows manager column + admin actions. */
  admin: boolean;
  /** Manager id, "none" (no manager) or null (all). */
  managerId: string | null;
  /** Limits PAID orders by paid_at; pending orders always show. */
  range?: { from: string; to: string };
  showStats?: boolean;
};

async function load({ managerId, range, showStats = true }: Props) {
  await releaseExpiredReservations(getDb());
  const rows = await fetchOrdersForManager(getDb(), managerId, range);

  const cashWaiting = rows.filter((r) => r.order.status === "PENDING" && r.order.method === "CASH");
  const otherPending = rows.filter((r) => r.order.status === "PENDING" && r.order.method !== "CASH");
  const paid = rows.filter((r) => r.order.status === "PAID");
  const collected = paid.reduce((a, r) => a + r.order.amount_paise, 0);
  const cashCollected = paid
    .filter((r) => r.order.method === "CASH")
    .reduce((a, r) => a + r.order.amount_paise, 0);

  if (!showStats) return { rows, cashWaiting, otherPending, paid, stats: null };
  // Card + customer numbers for the same scope (one manager, or all for admins).
  const scopeId = managerId;
  const db = getDb();
  const cardScope =
    scopeId === "none" ? isNull(schema.cards.manager_id) : scopeId ? eq(schema.cards.manager_id, scopeId) : undefined;
  const custScope =
    scopeId === "none" ? isNull(schema.profiles.referred_by) : scopeId ? eq(schema.profiles.referred_by, scopeId) : undefined;
  const [cardCounts, custCount] = await Promise.all([
    db
      .select({ status: schema.cards.status, n: count() })
      .from(schema.cards)
      .where(and(isNull(schema.cards.deleted_at), cardScope))
      .groupBy(schema.cards.status),
    db
      .select({ n: count() })
      .from(schema.profiles)
      .where(and(eq(schema.profiles.role, "client"), isNull(schema.profiles.deleted_at), custScope))
      .get(),
  ]);
  const cc = (st: string) => cardCounts.find((r) => r.status === st)?.n ?? 0;
  const allotted = cardCounts.reduce((a, r) => a + r.n, 0);
  const monthStart = istMonthStart();
  const monthPaid = paid.filter((r) => r.order.paid_at && r.order.paid_at >= monthStart);
  const { points_per_card: ppc } = await getSettings(db);
  const monthTotal = monthPaid.reduce((a, r) => a + r.order.amount_paise, 0);

  const stats: [string, string, string?][] = [
    ["Sales this month", formatInr(monthTotal), `${monthPaid.length} card${monthPaid.length === 1 ? "" : "s"}`],
    ["Total sales", formatInr(collected), `${paid.length} paid · cash ${formatInr(cashCollected)}`],
    ["Cards sold", String(cc("ACTIVE")), `of ${allotted} allotted`],
    ["Awaiting payment", String(cc("RESERVED")), "registered, not paid"],
    ["Cards not active", String(cc("UNCLAIMED")), cc("BLOCKED") ? `${cc("BLOCKED")} deactivated` : "in stock"],
    ["Customers", String(custCount?.n ?? 0), "referred"],
    ["Cash to approve", String(cashWaiting.length), cashWaiting.length ? "needs action" : "all clear"],
    ["Incentive points", `${monthPaid.length * ppc}`, `this month · ${paid.length * ppc} total (${ppc}/card)`],
    ["Conversion", allotted ? `${Math.round((cc("ACTIVE") / allotted) * 100)}%` : "—", "sold / allotted"],
  ];

  return { rows, cashWaiting, otherPending, paid, stats };
}

/** Payments: stats, cash waiting for approval, started-not-paid, paid & invoiced. Shared by /manager and the admin Managers hub. */
export async function ManagerPaymentsView(props: Props) {
  const { admin } = props;
  const { cashWaiting, otherPending, paid, stats } = await load(props);
  const mgrLabel = (r: { manager_name: string | null; manager_username: string | null }) =>
    r.manager_name || (r.manager_username ? `@${r.manager_username}` : "No manager");

  return (
    <div className="space-y-8">

      {stats ? (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {stats.map(([label, value, sub]) => (
          <div key={label} className="rounded-2xl border border-hb-sand/80 bg-white p-4 shadow-soft">
            <p className="text-xs text-hb-leaf">{label}</p>
            <p className="mt-1 text-2xl font-semibold text-hb-ink">{value}</p>
            {sub ? <p className="mt-0.5 text-[11px] text-hb-leaf">{sub}</p> : null}
          </div>
        ))}
      </div>
      ) : null}

      <section className="rounded-2xl border border-hb-sand/80 bg-white p-5 shadow-soft">
        <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-hb-leaf">
          Cash waiting for approval
        </h2>
        {cashWaiting.length === 0 ? (
          <p className="mt-4 text-sm text-hb-leaf">Nothing to approve right now.</p>
        ) : (
          <ul className="mt-4 divide-y divide-hb-sand/70">
            {cashWaiting.map(({ order, full_name, ...r }) => (
              <li key={order.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="font-semibold text-hb-ink">{order.customer_name || full_name}</p>
                  <p className="text-xs text-hb-leaf">
                    {order.customer_phone} · Card {order.card_id} · {when(order.updated_at)}
                    {admin ? <> · Manager: {mgrLabel(r)}</> : null}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold">{formatInr(order.amount_paise)}</span>
                  {order.cash_code_hash ? <Badge tone="warn">Code issued</Badge> : null}
                  {admin ? <AdminActivateButton cardId={order.card_id} label="Mark paid & activate" /> : null}
                  <CashApproveButton
                    orderId={order.id}
                    amount={formatInr(order.amount_paise)}
                    customer={order.customer_name || full_name || "the customer"}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {otherPending.length > 0 ? (
        <section className="rounded-2xl border border-hb-sand/80 bg-white p-5 shadow-soft">
          <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-hb-leaf">
            Started, not paid yet
          </h2>
          <ul className="mt-4 divide-y divide-hb-sand/70">
            {otherPending.map(({ order, full_name, ...r }) => (
              <li key={order.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                <span>
                  <b>{order.customer_name || full_name}</b> · Card {order.card_id}
                  {order.method === "UPI" ? " · UPI started" : ""}
                  {admin ? <> · Manager: {mgrLabel(r)}</> : null}
                </span>
                <span className="flex items-center gap-3 text-hb-leaf">
                  {when(order.created_at)}
                  {admin ? <AdminActivateButton cardId={order.card_id} label="Mark paid & activate" /> : null}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="rounded-2xl border border-hb-sand/80 bg-white p-5 shadow-soft">
        <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-hb-leaf">
          Paid &amp; invoiced
        </h2>
        {paid.length === 0 ? (
          <p className="mt-4 text-sm text-hb-leaf">No payments yet.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="text-xs uppercase tracking-[0.1em] text-hb-leaf">
                <tr>
                  <th className="py-2">Invoice</th>
                  <th className="py-2">Customer</th>
                  {admin ? <th className="py-2">Manager</th> : null}
                  <th className="py-2">Mode</th>
                  <th className="py-2">Paid</th>
                  <th className="py-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hb-sand/70">
                {paid.map(({ order, full_name, ...r }) => (
                  <tr key={order.id}>
                    <td className="py-2">
                      <Link href={`/invoice/${order.id}`} className="font-semibold text-hb-action">
                        {order.invoice_no}
                      </Link>
                    </td>
                    <td className="py-2">{order.customer_name || full_name}</td>
                    {admin ? (
                      <td className="py-2">
                        {mgrLabel(r)}
                        {order.manager_moved_at ? (
                          <span
                            className="block text-xs text-hb-leaf"
                            title={`Moved ${when(order.manager_moved_at)}`}
                          >
                            Sold under{" "}
                            {r.moved_from_name || (r.moved_from_username ? `@${r.moved_from_username}` : "No manager")}
                          </span>
                        ) : null}
                      </td>
                    ) : null}
                    <td className="py-2">{order.method}</td>
                    <td className="py-2">{when(order.paid_at)}</td>
                    <td className="py-2 text-right">{formatInr(order.amount_paise)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
