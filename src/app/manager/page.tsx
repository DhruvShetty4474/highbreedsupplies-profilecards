import { requireManagerPage } from "@/lib/auth";
import { isAdminRole } from "@/lib/roles";
import { redirect } from "next/navigation";
import { ManagerPaymentsView } from "@/components/manager/payments-view";

export const metadata = { title: "Manager · Payments" };

export default async function ManagerPaymentsPage({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const me = await requireManagerPage();
  // Admins use the Managers hub inside the admin panel.
  if (isAdminRole(me.role)) {
    const { m } = await searchParams;
    redirect(m ? `/admin/managers/payments?m=${encodeURIComponent(m)}` : "/admin/managers/payments");
  }
  return (
    <div className="space-y-8">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-hb-leaf">Manager</p>
        <h1 className="mt-1 font-display text-4xl text-hb-ink">Dashboard</h1>
      </header>
      <ManagerPaymentsView admin={false} managerId={me.user_id} />
    </div>
  );
}
