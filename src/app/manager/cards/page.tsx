import { ManagerCardsView } from "@/components/manager/cards-view";
import { requireManagerPage } from "@/lib/auth";
import { isAdminRole } from "@/lib/roles";
import { redirect } from "next/navigation";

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
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-hb-leaf">Manager</p>
      <h1 className="mt-1 font-display text-4xl text-hb-ink">Card inventory</h1>
      <div className="mt-6">
        <ManagerCardsView admin={false} managerId={me.user_id} />
      </div>
    </div>
  );
}
