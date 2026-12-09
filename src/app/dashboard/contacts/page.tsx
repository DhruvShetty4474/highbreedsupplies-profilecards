import { getSessionProfile } from "@/lib/auth";
import { fetchLeadsForUser, fetchStats } from "@/lib/data";
import { avatarHue, initials } from "@/lib/utils";
import { format } from "date-fns";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/ui/page-header";

export const metadata = { title: "Contacts" };

export default async function DashboardContactsPage() {
  const profile = await getSessionProfile();
  if (!profile) redirect("/login");
  const [leads, stats] = await Promise.all([
    fetchLeadsForUser(profile.user_id),
    fetchStats(profile.user_id),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader title="Contacts" sub="Who saved your contact, and the people who shared their details with you" />

      <section
        aria-label="Contact numbers"
        className="grid animate-fade-up grid-cols-2 gap-px overflow-hidden rounded-xl border border-hb-sand/80 bg-hb-sand/60"
      >
        {[
          { label: "Saved your contact", value: stats.contact_saves, hint: "Times your contact card was saved to a phone" },
          { label: "Shared their details", value: leads.length, hint: "Listed below: call, email or save them back" },
        ].map((n) => (
          <div key={n.label} className="flex flex-col bg-white px-4 py-3.5 sm:px-5 sm:py-4">
            <span className="text-xs font-medium text-stone-500">{n.label}</span>
            <span className="mt-1 text-2xl font-semibold tabular-nums tracking-tight text-hb-ink sm:text-[1.75rem]">
              {n.value.toLocaleString("en-IN")}
            </span>
            <span className="mt-auto pt-1.5 text-xs text-stone-500">{n.hint}</span>
          </div>
        ))}
      </section>

      <div className="animate-fade-up overflow-hidden rounded-xl border border-hb-sand/80 bg-white [animation-delay:60ms]">
        <div className="hidden grid-cols-[1.2fr_1fr_1fr_120px] gap-4 border-b border-hb-sand/60 px-5 py-2 text-xs text-stone-500 md:grid">
          <span>Contact</span>
          <span>Email or phone</span>
          <span>Note</span>
          <span>Date</span>
        </div>
        <ul className="divide-y divide-hb-sand/60">
          {leads.length === 0 ? (
            <li className="px-5 py-12 text-center text-sm text-stone-500">
              No leads yet. Share your public page and people who leave their details show up here.
            </li>
          ) : (
            leads.map((lead) => {
              const hue = avatarHue(lead.visitor_name);
              return (
                <li
                  key={lead.id}
                  className="grid gap-1.5 px-4 py-3 transition-colors hover:bg-hb-fog sm:px-5 md:grid-cols-[1.2fr_1fr_1fr_120px] md:items-center md:gap-4"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-xs font-semibold text-white"
                      style={{ backgroundColor: `hsl(${hue} 38% 40%)` }}
                    >
                      {initials(lead.visitor_name) || "+"}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-hb-ink">{lead.visitor_name}</p>
                      <p className="truncate text-xs text-stone-500 md:hidden">
                        {lead.visitor_email || lead.visitor_phone || "No email or phone"}
                      </p>
                    </div>
                  </div>
                  <p className="hidden truncate text-sm text-hb-ink md:block">
                    {lead.visitor_email || lead.visitor_phone || "—"}
                  </p>
                  <p className="truncate pl-12 text-sm text-stone-500 md:pl-0">{lead.visitor_note || (
                    <span className="hidden md:inline">—</span>
                  )}</p>
                  <p className="pl-12 text-xs tabular-nums text-stone-500 md:pl-0">
                    {format(new Date(lead.created_at), "d MMM yyyy")}
                  </p>
                </li>
              );
            })
          )}
        </ul>
      </div>
    </div>
  );
}
