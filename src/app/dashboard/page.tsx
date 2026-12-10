import { getSessionProfile } from "@/lib/auth";
import { fetchLeadsForUser, fetchStats } from "@/lib/data";
import { ArrowUpRight, Briefcase, ChevronRight, CreditCard, ExternalLink, Users, Wrench } from "lucide-react";
import { isAdminRole } from "@/lib/roles";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PageHeader, SectionTitle, btnPrimary, btnSecondary } from "@/components/ui/page-header";

export const metadata = { title: "Overview" };

const num = (n: number) => n.toLocaleString("en-IN");

export default async function DashboardHomePage() {
  const profile = await getSessionProfile();
  if (!profile) redirect("/login");

  const [leads, stats] = await Promise.all([fetchLeadsForUser(profile.user_id), fetchStats(profile.user_id)]);

  const numbers = [
    { label: "Profile visits", value: stats.reaches, hint: "Card taps, scans and link opens" },
    { label: "Contacts saved", value: stats.contact_saves, hint: "People who saved you to their phone" },
    { label: "Profile shares", value: stats.shares, hint: "Times your page was shared" },
  ];
  const canManage = profile.role === "manager" || isAdminRole(profile.role);
  const actions = [
    ...(canManage ? [{ href: "/manager", label: "Manager dashboard", icon: Briefcase }] : []),
    { href: "/dashboard/pages", label: "Edit your profile", icon: Wrench },
    { href: "/dashboard/devices", label: "Your HighCard", icon: CreditCard },
    { href: "/dashboard/contacts", label: "Contacts and leads", icon: Users },
    { href: `/${profile.username}`, label: "Open your public page", icon: ArrowUpRight, external: true },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Overview" sub={`@${profile.username} · how people find and save your card`}>
        {canManage ? (
          <Link href="/manager" className={btnSecondary}>
            <Briefcase className="h-4 w-4" /> Manager dashboard
          </Link>
        ) : null}
        <Link href={`/${profile.username}`} target="_blank" className={btnPrimary}>
          View public page <ExternalLink className="h-4 w-4" />
        </Link>
      </PageHeader>

      <section
        aria-label="Your numbers"
        className="grid animate-fade-up grid-cols-3 gap-px overflow-hidden rounded-xl border border-hb-sand/80 bg-hb-sand/60"
      >
        {numbers.map((n) => (
          <div key={n.label} className="flex flex-col bg-white px-3 py-3.5 sm:px-5 sm:py-4">
            <span className="text-xs font-medium leading-tight text-stone-500">{n.label}</span>
            <span className="mt-1 text-2xl font-semibold tabular-nums tracking-tight text-hb-ink sm:text-[1.75rem]">{num(n.value)}</span>
            <span className="mt-auto hidden pt-1.5 text-xs text-stone-500 sm:block">{n.hint}</span>
          </div>
        ))}
      </section>

      <div className="grid animate-fade-up items-start gap-5 [animation-delay:60ms] lg:grid-cols-2">
        <section>
          <SectionTitle>Quick actions</SectionTitle>
          <ul className="divide-y divide-hb-sand/60 overflow-hidden rounded-xl border border-hb-sand/80 bg-white">
            {actions.map(({ href, label, icon: Icon, external }) => (
              <li key={label}>
                <Link
                  href={href}
                  target={external ? "_blank" : undefined}
                  className="hb-focus group flex items-center gap-3 px-4 py-3 text-sm text-hb-ink transition-colors hover:bg-hb-fog"
                >
                  <Icon className="h-4 w-4 shrink-0 text-stone-500" />
                  <span className="flex-1">{label}</span>
                  <ChevronRight className="h-4 w-4 text-stone-400 transition-colors group-hover:text-hb-ink" />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <SectionTitle
            aside={
              leads.length ? (
                <Link href="/dashboard/contacts" className="hb-focus rounded font-semibold text-hb-forest underline-offset-4 hover:underline">
                  See all {num(leads.length)}
                </Link>
              ) : undefined
            }
          >
            Recent leads
          </SectionTitle>
          {leads.length === 0 ? (
            <p className="rounded-xl border border-dashed border-hb-sand bg-white px-4 py-6 text-center text-sm text-stone-500">
              No leads yet. Share your public page and people who leave their details show up here.
            </p>
          ) : (
            <ul className="divide-y divide-hb-sand/60 overflow-hidden rounded-xl border border-hb-sand/80 bg-white">
              {leads.slice(0, 4).map((lead) => (
                <li key={lead.id} className="px-4 py-3 text-sm">
                  <p className="font-medium text-hb-ink">{lead.visitor_name}</p>
                  <p className="truncate text-xs text-stone-500">{lead.visitor_note || lead.visitor_email || "No note"}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
