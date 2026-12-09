import { ManagerCustomersView } from "@/components/manager/customers-view";
import { requireManagerPage } from "@/lib/auth";
import { isAdminRole } from "@/lib/roles";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/ui/page-header";

export const metadata = { title: "Manager · Customers" };

export default async function ManagerCustomersPage({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const me = await requireManagerPage();
  if (isAdminRole(me.role)) {
    const { m } = await searchParams;
    redirect(m ? `/admin/managers/customers?m=${encodeURIComponent(m)}` : "/admin/managers/customers");
  }
  return (
    <div>
      <div className="mb-5">
        <PageHeader title="My customers" sub="Everyone who activated a card through you" />
      </div>
      <ManagerCustomersView admin={false} managerId={me.user_id} />
    </div>
  );
}
