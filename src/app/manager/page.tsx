import { requireManagerPage } from "@/lib/auth";
import { isAdminRole } from "@/lib/roles";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/ui/page-header";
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
    <div className="space-y-6">
      <PageHeader title="Dashboard" sub="Your sales, cash waiting for approval and invoices" />
      <ManagerPaymentsView admin={false} managerId={me.user_id} />
    </div>
  );
}
