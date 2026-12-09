import { and, count, desc, eq, gte, isNotNull, isNull, sum } from "drizzle-orm";
import { BellRing, Check, ChevronRight, Cpu, Plus, UserX, Wallet } from "lucide-react";
import Link from "next/link";
import { AdminQuickActions } from "@/components/admin/quick-actions";
import { CountUp } from "@/components/admin/count-up";
import { getDb, schema } from "@/db";
import { requireAdminPage } from "@/lib/auth";
import { pendingRequestCount } from "@/lib/code-requests";
import { fetchAdminMetrics, fetchManagers } from "@/lib/data";
import { istMonthStart } from "@/lib/orders";
import { avatarHue, initials } from "@/lib/utils";
import { btnPrimary, btnSecondary } from "@/components/admin/page-header";

export const metadata = { title: "Admin Overview" };

function pct(n: number, total: number) {
  if (!total || !n) return "0%";
  const p = (n / total) * 100;
  return p < 1 ? "<1%" : `${Math.round(p)}%`;
}

/** Rupees without paise: "₹0", "₹12,500". */
const inr = (paise: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(paise / 100);

function ago(iso: string) {
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (d <= 0) return "Today";
  if (d === 1) return "Yesterday";
  if (d < 30) return `${d}d ago`;
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
}

export default async function AdminOverviewPage() {
  await requireAdminPage();
  const db = getDb();
  const p = schema.profiles;
  const o = schema.orders;
  const c = schema.cards;
  const [m, recent, pending, cashWaiting, month, noManager, assigned, mgrs, mgrCards, mgrSales, mgrCusts] = await Promise.all([
    fetchAdminMetrics(),
    // Only the newest few: the full list lives on Customers.
    db
      .select({
        user_id: p.user_id,
        full_name: p.full_name,
        username: p.username,
        avatar_url: p.avatar_url,
        views: p.stat_reaches,
        shares: p.stat_shares,
        created_at: p.created_at,
      })
      .from(p)
      .where(and(eq(p.role, "client"), isNull(p.deleted_at)))
      .orderBy(desc(p.created_at))
      .limit(10),
    pendingRequestCount(db).catch(() => 0),
    db.select({ n: count() }).from(o).where(and(eq(o.status, "PENDING"), eq(o.method, "CASH"))).get(),
    db.select({ n: count(), total: sum(o.amount_paise) }).from(o).where(and(eq(o.status, "PAID"), gte(o.paid_at, istMonthStart()))).get(),
    db.select({ n: count() }).from(p).where(and(eq(p.role, "client"), isNull(p.deleted_at), isNull(p.referred_by))).get(),
    db.select({ n: count() }).from(c).where(and(isNull(c.deleted_at), isNotNull(c.manager_id))).get(),
    fetchManagers(),
    db.select({ id: c.manager_id, n: count() }).from(c).where(isNull(c.deleted_at)).groupBy(c.manager_id),
    db.select({ id: o.manager_id, n: count(), total: sum(o.amount_paise) }).from(o).where(eq(o.status, "PAID")).groupBy(o.manager_id),
    db.select({ id: p.referred_by, n: count() }).from(p).where(and(eq(p.role, "client"), isNull(p.deleted_at))).groupBy(p.referred_by),
  ]);
  const idx = <T extends { id: string | null }>(rows: T[]) => new Map(rows.map((r) => [r.id, r]));
  const cardsBy = idx(mgrCards), salesBy = idx(mgrSales), custsBy = idx(mgrCusts);
  const managerRows = mgrs.slice(0, 5).map((x) => ({
    id: x.user_id,
    name: x.full_name || x.username,
    cards: cardsBy.get(x.user_id)?.n ?? 0,
    sold: salesBy.get(x.user_id)?.n ?? 0,
    sales: Number(salesBy.get(x.user_id)?.total ?? 0),
    customers: custsBy.get(x.user_id)?.n ?? 0,
  }));

  const now = new Date();
  const today = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Kolkata" }).format(now);
  const monthName = new Intl.DateTimeFormat("en-IN", { month: "long", timeZone: "Asia/Kolkata" }).format(now);

  const total = m.total_cards;
  const unprogrammed = Math.max(total - m.programmed, 0);

  // Things an admin should act on, most urgent first. Only shown when > 0.
  const attention = [
    { n: cashWaiting?.n ?? 0, icon: Wallet, href: "/admin/managers/payments", text: (n: number) => `${n} cash ${n === 1 ? "payment" : "payments"} to approve`, urgent: true },
    { n: pending, icon: BellRing, href: "/admin/requests", text: (n: number) => `${n} activation code ${n === 1 ? "request" : "requests"}`, urgent: true },
    { n: noManager?.n ?? 0, icon: UserX, href: "/admin/managers/customers?m=none", text: (n: number) => `${n} ${n === 1 ? "customer has" : "customers have"} no manager`, urgent: false },
    { n: unprogrammed, icon: Cpu, href: "/admin/programming", text: (n: number) => `${n} ${n === 1 ? "card" : "cards"} not programmed yet`, urgent: false },
  ].filter((a) => a.n > 0);

  const stats = [
    { label: "Cards", value: total, sub: `${m.programmed} programmed · ${m.batches} ${m.batches === 1 ? "batch" : "batches"}`, href: "/admin/cards" },
    { label: "Active", value: m.active, sub: `${pct(m.active, total)} of cards`, href: "/admin/cards" },
    { label: "Not active", value: m.unclaimed, sub: m.blocked ? `${m.blocked} blocked` : "Waiting to be claimed", href: "/admin/cards" },
    { label: "Customers", value: m.total_profiles, sub: `${m.total_leads} ${m.total_leads === 1 ? "lead" : "leads"} from share pages`, href: "/admin/customers" },
    { label: `Sales · ${monthName}`, money: inr(Number(month?.total ?? 0)), sub: `${month?.n ?? 0} ${month?.n === 1 ? "card" : "cards"} sold`, href: "/admin/managers?r=this-month" },
  ];
  const pipeline = [
    { label: "Created", n: total, href: "/admin/cards" },
    { label: "Assigned to a manager", n: assigned?.n ?? 0, href: "/admin/managers/cards" },
    { label: "Chip programmed", n: m.programmed, href: "/admin/programming" },
    { label: "Active (customer using it)", n: m.active, href: "/admin/cards" },
  ];
  const box = "rounded-xl border border-hb-sand/80 bg-white";
  const heading = "mb-2 text-[13px] font-semibold text-hb-forest";

  return (
    <div className="space-y-5 lg:space-y-6">
      <header className="flex animate-fade-up flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="font-display text-[1.375rem] leading-tight text-hb-ink sm:text-[1.75rem]">Overview</h1>
          <p className="mt-1 text-sm text-stone-500">{today}</p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <Link href="/admin/customers?new=1" className={btnSecondary}>
            <Plus className="h-4 w-4" /> New customer
          </Link>
          <Link href="/admin/cards" className={btnPrimary}>
            <Plus className="h-4 w-4" /> New cards
          </Link>
        </div>
      </header>

      {/* One strip of numbers: 2 columns on phones, 3 on tablets, 5 on desktop */}
      <section aria-label="Key numbers" className="grid animate-fade-up grid-cols-2 gap-px overflow-hidden rounded-xl border border-hb-sand/80 bg-hb-sand/60 sm:grid-cols-3 lg:grid-cols-5">
        {stats.map((st, i) => (
          <Link
            key={st.label}
            href={st.href}
            className={`hb-focus group flex flex-col bg-white px-4 py-3.5 transition-colors hover:bg-hb-fog sm:px-5 sm:py-4 ${i === stats.length - 1 ? "col-span-2 lg:col-span-1" : ""}`}
          >
            <span className="text-xs font-medium text-stone-500">{st.label}</span>
            <span className="mt-1 text-2xl font-semibold tabular-nums tracking-tight text-hb-ink sm:text-[1.75rem]">
              {st.money ?? <CountUp value={st.value ?? 0} />}
            </span>
            <span className="mt-auto truncate pt-1.5 text-xs text-stone-500">{st.sub}</span>
          </Link>
        ))}
      </section>

      <div className="grid gap-5 lg:grid-cols-5 lg:gap-6">
        <div className="space-y-5 lg:col-span-3 lg:space-y-6">
        <section aria-labelledby="att-title" className="animate-fade-up" style={{ animationDelay: "60ms" }}>
          <h2 id="att-title" className={heading}>Needs attention</h2>
          {attention.length === 0 ? (
            <p className={`${box} flex items-center gap-3 px-4 py-3 text-sm text-stone-500`}>
              <Check className="h-4 w-4 text-hb-leaf" /> All clear, nothing is waiting on you
            </p>
          ) : (
            <ul className={`${box} divide-y divide-hb-sand/60 overflow-hidden`}>
              {attention.map(({ n, icon: Icon, href, text, urgent }) => (
                <li key={href}>
                  <Link href={href} className="hb-focus group flex items-center gap-3 px-3 py-2.5 transition-colors hover:bg-hb-fog">
                    <Icon className={`h-4 w-4 shrink-0 ${urgent ? "text-hb-danger" : "text-stone-500"}`} />
                    <span className="min-w-0 flex-1 text-sm text-hb-ink">{text(n)}</span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-stone-400 transition-colors group-hover:text-hb-ink" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="pipe-title" className="animate-fade-up [animation-delay:90ms]">
          <h2 id="pipe-title" className={heading}>Card pipeline</h2>
          <div className={`${box} space-y-3.5 p-4 sm:p-5`}>
            {pipeline.map((st) => (
              <Link key={st.label} href={st.href} className="hb-focus group block rounded-md">
                <span className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="text-hb-ink group-hover:underline group-hover:underline-offset-4">{st.label}</span>
                  <span className="tabular-nums text-hb-ink">
                    <span className="font-semibold">{st.n}</span>
                    <span className="ml-1.5 text-xs text-stone-500">{pct(st.n, total)}</span>
                  </span>
                </span>
                <span className="mt-1.5 block h-2 overflow-hidden rounded-full bg-stone-100" aria-hidden>
                  <span className="hb-grow block h-full origin-left rounded-full bg-[#147A5A]" style={{ width: `${st.n ? Math.max((st.n / Math.max(total, 1)) * 100, 1.5) : 0}%` }} />
                </span>
              </Link>
            ))}
          </div>
        </section>

        <section aria-labelledby="mgr-title" className="animate-fade-up [animation-delay:110ms]">
          <div className="mb-2 flex items-baseline justify-between gap-2">
            <h2 id="mgr-title" className="text-[13px] font-semibold text-hb-forest">Managers</h2>
            <Link href="/admin/managers" className="hb-focus rounded text-xs font-semibold text-hb-forest underline-offset-4 hover:underline">Open Managers</Link>
          </div>
          {managerRows.length === 0 ? (
            <p className={`${box} px-4 py-3 text-sm text-stone-500`}>No managers yet</p>
          ) : (
            <div className={`${box} overflow-x-auto`}>
              <table className="w-full min-w-[420px] text-sm">
                <thead>
                  <tr className="border-b border-hb-sand/60 text-left text-xs text-stone-500">
                    <th className="px-4 py-2 font-medium">Manager</th>
                    <th className="px-3 py-2 text-right font-medium">Cards</th>
                    <th className="px-3 py-2 text-right font-medium">Sold</th>
                    <th className="px-3 py-2 text-right font-medium">Sales</th>
                    <th className="px-4 py-2 text-right font-medium">Customers</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hb-sand/60 tabular-nums">
                  {managerRows.map((r) => (
                    <tr key={r.id} className="transition-colors hover:bg-hb-fog">
                      <td className="px-4 py-2.5">
                        <Link href={`/admin/managers?m=${r.id}`} className="hb-focus rounded font-medium text-hb-ink underline-offset-4 hover:underline">{r.name}</Link>
                      </td>
                      <td className="px-3 py-2.5 text-right">{r.cards}</td>
                      <td className="px-3 py-2.5 text-right">{r.sold}</td>
                      <td className="px-3 py-2.5 text-right">{inr(r.sales)}</td>
                      <td className="px-4 py-2.5 text-right">{r.customers}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
        {/* Phones/tablets only: the sidebar is behind the menu button there. */}
        <AdminQuickActions className="animate-fade-up lg:hidden" />
        </div>

        <section aria-labelledby="recent-title" className="animate-fade-up lg:col-span-2" style={{ animationDelay: "120ms" }}>
          <h2 id="recent-title" className={heading}>Newest customers</h2>
          {recent.length === 0 ? (
            <p className={`${box} px-4 py-3 text-sm text-stone-500`}>No customers yet</p>
          ) : (
            <div className={`${box} overflow-hidden`}>
            <ul className="divide-y divide-hb-sand/60">
              {recent.map((c) => {
                const name = c.full_name || c.username;
                return (
                  <li key={c.user_id}>
                    <Link href={`/admin/customers/${c.user_id}`} className="hb-focus group flex items-center gap-3 px-3 py-2 transition-colors hover:bg-hb-fog">
                      <span
                        className="grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-full text-[11px] font-semibold text-white"
                        style={{ backgroundColor: `hsl(${avatarHue(name)} 38% 40%)` }}
                      >
                        {c.avatar_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={c.avatar_url} alt="" className="h-full w-full object-cover" />
                        ) : (
                          initials(name)
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-hb-ink">{name}</span>
                        <span className="block truncate text-xs tabular-nums text-stone-500">
                          {c.views.toLocaleString("en-IN")} {c.views === 1 ? "view" : "views"} · {c.shares.toLocaleString("en-IN")}{" "}
                          {c.shares === 1 ? "share" : "shares"}
                        </span>
                      </span>
                      <span className="shrink-0 text-xs tabular-nums text-stone-500">{ago(c.created_at)}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
            <Link
              href="/admin/customers"
              className="hb-focus flex items-center justify-between gap-2 border-t border-hb-sand/60 px-3 py-2.5 text-sm font-medium text-hb-forest transition-colors hover:bg-hb-fog"
            >
              See all {m.total_profiles.toLocaleString("en-IN")} customers
              <ChevronRight className="h-4 w-4 text-stone-400" />
            </Link>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
