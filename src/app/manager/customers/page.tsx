import { ManagerCustomersView } from "@/components/manager/customers-view";
import { requireManagerPage } from "@/lib/auth";
import { isAdminRole } from "@/lib/roles";
import { redirect } from "next/navigation";

export const metadata = { title: "Manager · Customers" };

export default async function ManagerCustomersPage({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const me = await requireManagerPage();
  if (isAdminRole(me.role)) {
    const { m } = await searchParams;
    redirect(m ? `/admin/managers/customers?m=${encodeURIComponent(m)}` : "/admin/managers/customers");
  }
  return (
    <div>
      <header className="mb-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-hb-leaf">Manager</p>
        <h1 className="mt-1 font-display text-4xl text-hb-ink">My customers</h1>
      </header>
      <ManagerCustomersView admin={false} managerId={me.user_id} />
    </div>
  );
}
