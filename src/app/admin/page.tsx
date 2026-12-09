import { and, count, desc, eq, gte, inArray, isNull, sum } from "drizzle-orm";
import { ArrowUpRight, BellRing, Check, ChevronRight, Cpu, Plus, UserX, Wallet } from "lucide-react";
import Link from "next/link";
import { AdminQuickActions } from "@/components/admin/quick-actions";
import { CountUp } from "@/components/admin/count-up";
import { getDb, schema } from "@/db";
import { requireAdminPage } from "@/lib/auth";
import { pendingRequestCount } from "@/lib/code-requests";
import { fetchAdminMetrics } from "@/lib/data";
import { formatInr, istMonthStart } from "@/lib/orders";

export const metadata = { title: "Admin Overview" };

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "?";
}

function pct(n: number, total: number) {
  if (!total || !n) return "0%";
  const p = (n / total) * 100;
  return p < 1 ? "<1%" : `${Math.round(p)}%`;
}

function ago(iso: string) {
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (d <= 0) return "Today";
  if (d === 1) return "Yesterday";
  if (d < 30) return `${d}d ago`;
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
}

export default async function AdminOverviewPage() {
  const me = await requireAdminPage();
  const db = getDb();
  const p = schema.profiles;
  const o = schema.orders;
  const [m, recent, pending, cashWaiting, month, noManager] = await Promise.all([
    fetchAdminMetrics(),
    // Only the 5 newest: the full list lives on Customers.
    db
      .select({ user_id: p.user_id, full_name: p.full_name, username: p.username, role: p.role, created_at: p.created_at })
      .from(p)
      .where(and(inArray(p.role, ["client", "manager"]), isNull(p.deleted_at)))
      .orderBy(desc(p.created_at))
      .limit(5),
    pendingRequestCount(db).catch(() => 0),
    db.select({ n: count() }).from(o).where(and(eq(o.status, "PENDING"), eq(o.method, "CASH"))).get(),
    db.select({ n: count(), total: sum(o.amount_paise) }).from(o).where(and(eq(o.status, "PAID"), gte(o.paid_at, istMonthStart()))).get(),
    db.select({ n: count() }).from(p).where(and(eq(p.role, "client"), isNull(p.deleted_at), isNull(p.referred_by))).get(),
  ]);

  const now = new Date();
  const hour = Number(new Intl.DateTimeFormat("en-IN", { hour: "numeric", hourCycle: "h23", timeZone: "Asia/Kolkata" }).format(now));
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const today = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Kolkata" }).format(now);
  const monthName = new Intl.DateTimeFormat("en-IN", { month: "long", timeZone: "Asia/Kolkata" }).format(now);

  const total = m.total_cards;
  const unprogrammed = Math.max(total - m.programmed, 0);
  const segments = [
    { label: "Active", value: m.active, bar: "bg-hb-forest", dot: "bg-hb-forest" },
    { label: "Not active", value: m.unclaimed, bar: "bg-hb-gold/70", dot: "bg-hb-gold" },
    ...(m.blocked ? [{ label: "Blocked", value: m.blocked, bar: "bg-red-400", dot: "bg-red-400" }] : []),
  ];

  // Things an admin should act on, most urgent first. Only shown when > 0.
  const attention = [
    { n: cashWaiting?.n ?? 0, icon: Wallet, href: "/admin/managers/payments", text: (n: number) => `${n} cash ${n === 1 ? "payment" : "payments"} to approve`, urgent: true },
    { n: pending, icon: BellRing, href: "/admin/requests", text: (n: number) => `${n} activation code ${n === 1 ? "request" : "requests"}`, urgent: true },
    { n: noManager?.n ?? 0, icon: UserX, href: "/admin/managers/customers?m=none", text: (n: number) => `${n} ${n === 1 ? "customer has" : "customers have"} no manager`, urgent: false },
    { n: unprogrammed, icon: Cpu, href: "/admin/programming", text: (n: number) => `${n} ${n === 1 ? "card" : "cards"} not programmed yet`, urgent: false },
  ].filter((a) => a.n > 0);

  const card = "rounded-2xl border border-hb-sand/80 bg-white shadow-soft";

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Header: greeting + the two most common "create" actions */}
      <header className="flex animate-fade-up flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-medium text-hb-leaf">{today}</p>
          <h1 className="mt-1 font-display text-[1.75rem] leading-tight text-hb-ink sm:text-4xl">
            {greeting}, <span className="break-words">{me.full_name || "Admin"}</span>
          </h1>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <Link href="/admin/customers" className="hb-focus inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-hb-sand bg-white px-4 text-sm font-semibold text-hb-forest transition-colors hover:bg-hb-fog sm:h-10">
            <Plus className="h-4 w-4" /> Customer
          </Link>
          <Link href="/admin/cards" className="hb-focus inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-hb-deep px-4 text-sm font-semibold text-white transition hover:brightness-110 sm:h-10">
            <Plus className="h-4 w-4" /> Card batch
          </Link>
        </div>
      </header>

      {/* Numbers */}
      <section aria-label="Key numbers" className="grid gap-3 sm:gap-4 lg:grid-cols-3">
        <div className={`${card} animate-fade-up p-4 sm:p-6 lg:col-span-2`}>
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-hb-forest">Cards</p>
              <p className="mt-1 font-display text-4xl leading-none text-hb-ink sm:text-5xl"><CountUp value={total} /></p>
              <p className="mt-2 text-xs text-hb-leaf">
                {m.programmed} programmed · {m.batches} {m.batches === 1 ? "batch" : "batches"}
              </p>
            </div>
            <Link href="/admin/cards" className="hb-focus -mr-1 inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-semibold text-hb-forest transition-colors hover:bg-hb-fog">
              Inventory <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-5 flex h-2.5 w-full gap-0.5 overflow-hidden rounded-full bg-hb-fog sm:mt-6" role="img" aria-label={`${m.active} active and ${m.unclaimed} not active, out of ${total} cards`}>
            {total > 0
              ? segments.map((s) =>
                  s.value > 0 ? <div key={s.label} className={`hb-grow h-full ${s.bar}`} style={{ width: `${Math.max((s.value / total) * 100, 1.5)}%` }} /> : null
                )
              : null}
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
            {segments.map((s) => (
              <div key={s.label}>
                <dt className="flex items-center gap-2 text-xs text-hb-leaf"><span className={`h-2 w-2 rounded-full ${s.dot}`} /> {s.label}</dt>
                <dd className="mt-1 flex items-baseline gap-2">
                  <span className="font-display text-2xl text-hb-ink"><CountUp value={s.value} /></span>
                  <span className="text-xs text-hb-leaf">{pct(s.value, total)}</span>
                </dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Right column: two compact tiles side by side on phones, stacked on desktop */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-1">
          <Link
            href="/admin/customers"
            style={{ animationDelay: "60ms" }}
            className="hb-focus group relative flex animate-fade-up flex-col overflow-hidden rounded-2xl bg-hb-sidebar p-4 text-white shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift sm:p-5"
          >
            <span aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-hb-gold/15 blur-2xl" />
            <span className="flex items-center justify-between text-sm font-semibold text-white/80">
              Customers <ArrowUpRight className="h-4 w-4 text-hb-goldSoft transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </span>
            <span className="mt-1 font-display text-4xl leading-none"><CountUp value={m.total_profiles} /></span>
            <span className="mt-auto pt-3 text-xs text-white/60">{m.total_leads} {m.total_leads === 1 ? "lead" : "leads"} from share pages</span>
          </Link>
          <Link
            href="/admin/managers?r=this-month"
            style={{ animationDelay: "100ms" }}
            className={`hb-focus ${card} group flex animate-fade-up flex-col p-4 transition hover:-translate-y-0.5 hover:shadow-lift sm:p-5`}
          >
            <span className="flex items-center justify-between text-sm font-semibold text-hb-forest">
              Sales · {monthName} <ArrowUpRight className="h-4 w-4 text-hb-leaf transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </span>
            <span className="mt-1 truncate font-display text-3xl leading-none text-hb-ink sm:text-4xl">{formatInr(Number(month?.total ?? 0))}</span>
            <span className="mt-auto pt-3 text-xs text-hb-leaf">{month?.n ?? 0} {month?.n === 1 ? "card" : "cards"} sold</span>
          </Link>
        </div>
      </section>

      {/* Needs attention */}
      <section aria-labelledby="att-title" className="animate-fade-up" style={{ animationDelay: "120ms" }}>
        <h2 id="att-title" className="mb-3 text-sm font-semibold text-hb-forest">Needs attention</h2>
        {attention.length === 0 ? (
          <p className={`${card} flex items-center gap-3 px-4 py-3 text-sm text-hb-leaf`}>
            <span className="grid h-8 w-8 place-items-center rounded-full bg-hb-fog text-hb-forest"><Check className="h-4 w-4" /></span>
            All clear. Nothing is waiting on you.
          </p>
        ) : (
          <ul className={`${card} divide-y divide-hb-sand/70 overflow-hidden`}>
            {attention.map(({ n, icon: Icon, href, text, urgent }) => (
              <li key={href}>
                <Link href={href} className="hb-focus group flex items-center gap-3 px-4 py-3 transition-colors hover:bg-hb-fog sm:px-5">
                  <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${urgent ? "bg-red-50 text-hb-danger" : "bg-hb-fog text-hb-forest"}`}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1 text-sm font-medium text-hb-ink">{text(n)}</span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-hb-leaf/60 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid gap-5 sm:gap-6 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <AdminQuickActions />
        </div>

        <section aria-labelledby="recent-title" className="lg:col-span-3">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 id="recent-title" className="text-sm font-semibold text-hb-forest">Newest customers</h2>
            <Link href="/admin/customers" className="hb-focus rounded text-sm font-semibold text-hb-forest underline-offset-4 hover:underline">See all</Link>
          </div>
          {recent.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-hb-sand bg-white p-6 text-center text-sm text-hb-leaf">
              No customers yet. <Link href="/admin/customers" className="font-semibold text-hb-forest underline">Create the first one</Link>
            </div>
          ) : (
            <ul className={`${card} divide-y divide-hb-sand/70 overflow-hidden`}>
              {recent.map((c, i) => {
                const name = c.full_name || c.username;
                return (
                  <li key={c.user_id} className="animate-fade-up" style={{ animationDelay: `${160 + i * 40}ms` }}>
                    <Link href={`/admin/customers/${c.user_id}`} className="hb-focus group flex items-center gap-3 px-4 py-3 transition-colors hover:bg-hb-fog sm:px-5">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-hb-fog text-xs font-bold text-hb-forest ring-1 ring-hb-sand">{initials(name)}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-hb-ink">{name}</span>
                        <span className="block truncate text-xs text-hb-leaf">@{c.username}</span>
                      </span>
                      <span className="hidden shrink-0 text-xs text-hb-leaf sm:inline">{ago(c.created_at)}</span>
                      {c.role === "manager" ? <span className="shrink-0 rounded-full bg-hb-fog px-2 py-0.5 text-[11px] font-semibold text-hb-forest">Manager</span> : null}
                      <ChevronRight className="h-4 w-4 shrink-0 text-hb-leaf/50 transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
