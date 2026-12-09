import { ManagerCardsView } from "@/components/manager/cards-view";
import { requireManagerPage } from "@/lib/auth";
import { isAdminRole } from "@/lib/roles";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/ui/page-header";

export const metadata = { title: "Manager · Cards" };
export const dynamic = "force-dynamic";

/** Cards allotted to this manager. No links/tokens shown. */
export default async function ManagerCardsPage({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const me = await requireManagerPage();
  if (isAdminRole(me.role)) {
    const { m } = await searchParams;
    redirect(m ? `/admin/managers/cards?m=${encodeURIComponent(m)}` : "/admin/managers/cards");
  }
  return (
    <div>
      <PageHeader title="Card inventory" sub="Cards given to you. Generate an activation code when you sell one" />
      <div className="mt-5">
        <ManagerCardsView admin={false} managerId={me.user_id} />
      </div>
    </div>
  );
}
