import { requireAdminPage } from "@/lib/auth";
import { AdminQuickActions } from "@/components/admin/quick-actions";
import { fetchAdminMetrics, fetchClientProfiles } from "@/lib/data";
import { ChevronRight } from "lucide-react";
import Link from "next/link";

export const metadata = { title: "Admin Overview" };

export default async function AdminOverviewPage() {
  const me = await requireAdminPage();
  const [metrics, profiles] = await Promise.all([fetchAdminMetrics(), fetchClientProfiles()]);
  const recent = profiles.slice(0, 8);

  const stats = [
    { label: "Total cards", value: metrics.total_cards },
    { label: "Active", value: metrics.active },
    { label: "Not active", value: metrics.unclaimed },
    { label: "Customers", value: metrics.total_profiles },
  ];

  return (
    <div className="space-y-8">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-hb-leaf">Overview</p>
        <h1 className="mt-1 font-display text-4xl text-hb-ink">Hi, {me.full_name || "Admin"}</h1>
      </header>

      <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {stats.map((s) => (
          <article key={s.label} className="rounded-2xl border border-hb-sand/80 bg-white p-4 shadow-soft sm:p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-hb-leaf sm:text-xs">{s.label}</p>
            <p className="mt-2 font-display text-3xl text-hb-ink sm:mt-3 sm:text-4xl">{s.value}</p>
          </article>
        ))}
      </section>

      <AdminQuickActions />

      <section>
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="font-display text-2xl text-hb-ink">Recent customers</h2>
          <Link href="/admin/customers" className="text-sm font-semibold text-hb-action">
            See all
          </Link>
        </div>
        {recent.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-hb-sand bg-white p-6 text-sm text-hb-leaf">
            No customers yet.
          </p>
        ) : (
          <ul className="overflow-hidden rounded-2xl border border-hb-sand/80 bg-white shadow-soft">
            {recent.map((p) => (
              <li key={p.user_id} className="border-b border-hb-sand/70 last:border-none">
                <Link
                  href={`/admin/customers/${p.user_id}`}
                  className="flex items-center gap-3 px-5 py-4 transition hover:bg-hb-fog/50"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-hb-ink">{p.full_name || p.username}</p>
                    <p className="text-sm text-hb-leaf">
                      @{p.username}
                      {p.role === "manager" ? " · Manager" : ""}
                    </p>
                  </div>
                  <ChevronRight className="h-5 w-5 text-hb-leaf" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
