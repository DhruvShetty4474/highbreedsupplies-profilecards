import { Suspense } from "react";
import { and, count, eq, isNull } from "drizzle-orm";
import { AddManagerDialog } from "@/components/admin/add-manager-dialog";
import { HubFilter } from "@/components/admin/hub-filter";
import { HubTabs } from "@/components/admin/hub-tabs";
import { getDb, schema } from "@/db";
import { requireAdminPage } from "@/lib/auth";
import { fetchManagers } from "@/lib/data";

export const dynamic = "force-dynamic";

/** Managers hub: one header, one filter (manager + dates, in the URL) and tabs for every manager task. */
export default async function ManagersHubLayout({ children }: { children: React.ReactNode }) {
  await requireAdminPage();
  const [managers, waiting] = await Promise.all([
    fetchManagers(),
    getDb()
      .select({ n: count() })
      .from(schema.orders)
      .where(and(eq(schema.orders.status, "PENDING"), eq(schema.orders.method, "CASH"), isNull(schema.orders.paid_at)))
      .get(),
  ]);
  const options = managers.map((m) => ({ user_id: m.user_id, full_name: m.full_name, username: m.username }));

  return (
    <div className="space-y-5">
      <header className="flex animate-fade-up flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl text-hb-ink sm:text-4xl">Managers</h1>
          <p className="mt-1 text-sm text-hb-leaf">
            {managers.length} {managers.length === 1 ? "manager" : "managers"} · sales, payments, cards, customers and payroll
          </p>
        </div>
        <AddManagerDialog />
      </header>
      <Suspense fallback={<div className="h-10" />}>
        <HubFilter managers={options} />
      </Suspense>
      <Suspense fallback={<div className="h-11 border-b border-hb-sand" />}>
        <HubTabs badge={waiting?.n ?? 0} />
      </Suspense>
      <div className="animate-fade-up pt-1">{children}</div>
    </div>
  );
}
