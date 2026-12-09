import { and, count, desc, eq, gte, inArray, isNull, sum } from "drizzle-orm";
import { BellRing, Check, ChevronRight, Cpu, Plus, UserX, Wallet } from "lucide-react";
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

  // Things an admin should act on, most urgent first. Only shown when > 0.
  const attention = [
    { n: cashWaiting?.n ?? 0, icon: Wallet, href: "/admin/managers/payments", text: (n: number) => `${n} cash ${n === 1 ? "payment" : "payments"} to approve`, urgent: true },
    { n: pending, icon: BellRing, href: "/admin/requests", text: (n: number) => `${n} activation code ${n === 1 ? "request" : "requests"}`, urgent: true },
    { n: noManager?.n ?? 0, icon: UserX, href: "/admin/managers/customers?m=none", text: (n: number) => `${n} ${n === 1 ? "customer has" : "customers have"} no manager`, urgent: false },
    { n: unprogrammed, icon: Cpu, href: "/admin/programming", text: (n: number) => `${n} ${n === 1 ? "card" : "cards"} not programmed yet`, urgent: false },
  ].filter((a) => a.n > 0);

  const stats = [
    { label: "Cards", value: total, sub: `${m.programmed} programmed · ${m.batches} ${m.batches === 1 ? "batch" : "batches"}`, href: "/admin/cards" },
    { label: "Active", value: m.active, sub: `${pct(m.active, total)} of cards`, href: "/admin/cards", bar: total ? (m.active / total) * 100 : 0 },
    { label: "Not active", value: m.unclaimed, sub: m.blocked ? `${m.blocked} blocked` : "Waiting to be claimed", href: "/admin/cards" },
    { label: "Customers", value: m.total_profiles, sub: `${m.total_leads} ${m.total_leads === 1 ? "lead" : "leads"} from share pages`, href: "/admin/customers" },
    { label: `Sales · ${monthName}`, money: formatInr(Number(month?.total ?? 0)), sub: `${month?.n ?? 0} ${month?.n === 1 ? "card" : "cards"} sold`, href: "/admin/managers?r=this-month" },
  ];
  const box = "rounded-xl border border-hb-sand/80 bg-white";
  const heading = "mb-2 text-[13px] font-semibold text-hb-forest";

  return (
    <div className="space-y-5 lg:space-y-6">
      <header className="flex animate-fade-up flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="font-display text-2xl leading-tight text-hb-ink sm:text-[1.75rem]">
            {greeting}, {me.full_name || "Admin"}
          </h1>
          <p className="mt-0.5 text-sm text-hb-leaf">{today}</p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <Link href="/admin/customers" className="hb-focus inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-hb-sand bg-white px-3.5 text-sm font-semibold text-hb-forest transition-colors hover:bg-hb-fog">
            <Plus className="h-4 w-4" /> Customer
          </Link>
          <Link href="/admin/cards" className="hb-focus inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-hb-deep px-3.5 text-sm font-semibold text-white transition hover:brightness-110">
            <Plus className="h-4 w-4" /> Card batch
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
            <span className="text-xs font-medium text-hb-leaf">{st.label}</span>
            <span className="mt-1 text-2xl font-semibold tabular-nums tracking-tight text-hb-ink sm:text-[1.75rem]">
              {st.money ?? <CountUp value={st.value ?? 0} />}
            </span>
            {st.bar !== undefined ? (
              <span className="mt-2 block h-1 overflow-hidden rounded-full bg-hb-fog" aria-hidden>
                <span className="hb-grow block h-full origin-left rounded-full bg-hb-forest" style={{ width: `${Math.max(st.bar, 2)}%` }} />
              </span>
            ) : null}
            <span className="mt-auto truncate pt-1.5 text-xs text-hb-leaf">{st.sub}</span>
          </Link>
        ))}
      </section>

      <div className="grid gap-5 lg:grid-cols-3 lg:gap-6">
        <section aria-labelledby="att-title" className="animate-fade-up" style={{ animationDelay: "60ms" }}>
          <h2 id="att-title" className={heading}>Needs attention</h2>
          {attention.length === 0 ? (
            <p className={`${box} flex items-center gap-3 px-4 py-3 text-sm text-hb-leaf`}>
              <Check className="h-4 w-4 text-hb-forest" /> All clear. Nothing is waiting on you.
            </p>
          ) : (
            <ul className={`${box} divide-y divide-hb-sand/60 overflow-hidden`}>
              {attention.map(({ n, icon: Icon, href, text, urgent }) => (
                <li key={href}>
                  <Link href={href} className="hb-focus group flex items-center gap-3 px-3 py-2.5 transition-colors hover:bg-hb-fog">
                    <Icon className={`h-4 w-4 shrink-0 ${urgent ? "text-hb-danger" : "text-hb-leaf"}`} />
                    <span className="min-w-0 flex-1 text-sm text-hb-ink">{text(n)}</span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-hb-sand transition-colors group-hover:text-hb-leaf" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <AdminQuickActions className="animate-fade-up [animation-delay:90ms]" />

        <section aria-labelledby="recent-title" className="animate-fade-up" style={{ animationDelay: "120ms" }}>
          <div className="mb-2 flex items-baseline justify-between gap-2">
            <h2 id="recent-title" className="text-[13px] font-semibold text-hb-forest">Newest customers</h2>
            <Link href="/admin/customers" className="hb-focus rounded text-xs font-semibold text-hb-forest underline-offset-4 hover:underline">See all</Link>
          </div>
          {recent.length === 0 ? (
            <p className={`${box} px-4 py-3 text-sm text-hb-leaf`}>No customers yet.</p>
          ) : (
            <ul className={`${box} divide-y divide-hb-sand/60 overflow-hidden`}>
              {recent.map((c) => {
                const name = c.full_name || c.username;
                return (
                  <li key={c.user_id}>
                    <Link href={`/admin/customers/${c.user_id}`} className="hb-focus group flex items-center gap-3 px-3 py-2 transition-colors hover:bg-hb-fog">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-hb-fog text-[11px] font-semibold text-hb-forest">{initials(name)}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-hb-ink">{name}</span>
                        <span className="block truncate text-xs text-hb-leaf">@{c.username}</span>
                      </span>
                      {c.role === "manager" ? <span className="shrink-0 text-[11px] font-semibold text-hb-forest">Manager</span> : null}
                      <span className="shrink-0 text-xs tabular-nums text-hb-leaf">{ago(c.created_at)}</span>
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
