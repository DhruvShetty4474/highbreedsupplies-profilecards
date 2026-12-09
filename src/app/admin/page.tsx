import { requireAdminPage } from "@/lib/auth";
import { AdminQuickActions } from "@/components/admin/quick-actions";
import { CountUp } from "@/components/admin/count-up";
import { fetchAdminMetrics, fetchClientProfiles } from "@/lib/data";
import { getDb } from "@/db";
import { pendingRequestCount } from "@/lib/code-requests";
import { ArrowRight, ArrowUpRight, BellRing, ChevronRight, Plus } from "lucide-react";
import Link from "next/link";

export const metadata = { title: "Admin Overview" };

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "?";
}

function pct(n: number, total: number) {
  if (!total || !n) return "0%";
  const p = (n / total) * 100;
  return p < 1 ? "<1%" : `${Math.round(p)}%`;
}

export default async function AdminOverviewPage() {
  const me = await requireAdminPage();
  const [m, profiles, pending] = await Promise.all([
    fetchAdminMetrics(),
    fetchClientProfiles(),
    pendingRequestCount(getDb()).catch(() => 0),
  ]);
  const recent = profiles.slice(0, 5);
  const now = new Date();
  const hour = Number(new Intl.DateTimeFormat("en-IN", { hour: "numeric", hourCycle: "h23", timeZone: "Asia/Kolkata" }).format(now));
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const today = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Kolkata" }).format(now);

  const total = m.total_cards;
  const segments = [
    { label: "Active", value: m.active, color: "bg-hb-forest", dot: "bg-hb-forest" },
    { label: "Not active", value: m.unclaimed, color: "bg-hb-gold/70", dot: "bg-hb-gold" },
    { label: "Blocked", value: m.blocked, color: "bg-red-400", dot: "bg-red-400" },
  ].filter((s) => s.value > 0 || s.label !== "Blocked");

  return (
    <div className="space-y-6">
      <header className="flex animate-fade-up flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-medium text-hb-leaf">{today}</p>
          <h1 className="mt-1 truncate font-display text-3xl text-hb-ink sm:text-4xl">
            {greeting}, {me.full_name || "Admin"}
          </h1>
        </div>
        <div className="flex w-full gap-2 sm:w-auto">
          <Link
            href="/admin/customers"
            className="hb-focus inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-hb-sand bg-white px-4 text-sm font-semibold text-hb-forest transition hover:border-hb-leaf/50 sm:flex-none"
          >
            <Plus className="h-4 w-4" /> Customer
          </Link>
          <Link
            href="/admin/cards"
            className="hb-focus inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-hb-deep px-4 text-sm font-semibold text-white transition hover:brightness-110 sm:flex-none"
          >
            <Plus className="h-4 w-4" /> Card batch
          </Link>
        </div>
      </header>

      {pending > 0 ? (
        <Link
          href="/admin/requests"
          className="hb-focus group flex animate-fade-up items-center gap-3 rounded-xl border border-hb-gold/40 bg-hb-gold/10 px-4 py-3 text-sm text-hb-ink transition hover:bg-hb-gold/15"
        >
          <BellRing className="h-4 w-4 shrink-0 text-hb-forest" />
          <span className="flex-1">
            <strong>{pending}</strong> activation code {pending === 1 ? "request is" : "requests are"} waiting
          </span>
          <span className="inline-flex items-center gap-1 font-semibold text-hb-forest">
            Review <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </Link>
      ) : null}

      <section aria-label="Key numbers" className="grid gap-4 lg:grid-cols-3">
        {/* Cards: one panel, one bar, instead of three disconnected tiles */}
        <div className="animate-fade-up rounded-2xl border border-hb-sand/80 bg-white p-5 shadow-soft sm:p-6 lg:col-span-2">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-hb-forest">Cards</p>
              <p className="mt-1 font-display text-5xl leading-none text-hb-ink">
                <CountUp value={total} />
              </p>
              <p className="mt-2 text-xs text-hb-leaf">
                {m.programmed} programmed · {m.batches} {m.batches === 1 ? "batch" : "batches"}
              </p>
            </div>
            <Link href="/admin/cards" className="hb-focus inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-semibold text-hb-action hover:bg-hb-fog">
              Inventory <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-6 flex h-2.5 w-full gap-0.5 overflow-hidden rounded-full bg-hb-fog" role="img" aria-label={`${m.active} active, ${m.unclaimed} not active of ${total} cards`}>
            {total > 0
              ? segments.map((s) =>
                  s.value > 0 ? (
                    <div key={s.label} className={`hb-grow h-full ${s.color}`} style={{ width: `${Math.max((s.value / total) * 100, 1.5)}%` }} />
                  ) : null
                )
              : null}
          </div>

          <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
            {segments.map((s) => (
              <div key={s.label}>
                <dt className="flex items-center gap-2 text-xs text-hb-leaf">
                  <span className={`h-2 w-2 rounded-full ${s.dot}`} /> {s.label}
                </dt>
                <dd className="mt-1 flex items-baseline gap-2">
                  <span className="font-display text-2xl text-hb-ink"><CountUp value={s.value} /></span>
                  <span className="text-xs text-hb-leaf">{pct(s.value, total)}</span>
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <Link
          href="/admin/customers"
          style={{ animationDelay: "60ms" }}
          className="hb-focus group relative flex animate-fade-up flex-col overflow-hidden rounded-2xl bg-hb-sidebar p-5 text-white shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift sm:p-6"
        >
          <span aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-hb-gold/15 blur-2xl" />
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-white/80">Customers</p>
            <ArrowUpRight className="h-4 w-4 text-hb-goldSoft transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </div>
          <p className="mt-1 font-display text-5xl leading-none"><CountUp value={m.total_profiles} /></p>
          <p className="mt-auto pt-6 text-xs text-white/60">
            {m.total_leads} {m.total_leads === 1 ? "lead" : "leads"} collected from share pages
          </p>
        </Link>
      </section>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <AdminQuickActions />
        </div>

        <section aria-labelledby="recent-title" className="lg:col-span-3">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 id="recent-title" className="text-sm font-semibold text-hb-forest">Recent customers</h2>
            <Link href="/admin/customers" className="hb-focus rounded text-sm font-semibold text-hb-action hover:underline">
              See all
            </Link>
          </div>
          {recent.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-hb-sand bg-white p-6 text-center text-sm text-hb-leaf">
              No customers yet.{" "}
              <Link href="/admin/customers" className="font-semibold text-hb-action">Create the first one</Link>
            </div>
          ) : (
            <ul className="divide-y divide-hb-sand/70 overflow-hidden rounded-2xl border border-hb-sand/80 bg-white shadow-soft">
              {recent.map((p, i) => {
                const name = p.full_name || p.username;
                return (
                  <li key={p.user_id} className="animate-fade-up" style={{ animationDelay: `${120 + i * 40}ms` }}>
                    <Link
                      href={`/admin/customers/${p.user_id}`}
                      className="hb-focus group flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-hb-fog/60 sm:px-5"
                    >
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-hb-fog text-xs font-bold text-hb-forest ring-1 ring-hb-sand transition-colors group-hover:bg-hb-deep group-hover:text-white">
                        {initials(name)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-hb-ink">{name}</span>
                        <span className="block truncate text-xs text-hb-leaf">@{p.username}</span>
                      </span>
                      {p.role === "manager" ? (
                        <span className="rounded-full bg-hb-fog px-2 py-0.5 text-[11px] font-semibold text-hb-forest">Manager</span>
                      ) : null}
                      <ChevronRight className="h-4 w-4 shrink-0 text-hb-leaf/50 transition-transform group-hover:translate-x-0.5 group-hover:text-hb-forest" />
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
