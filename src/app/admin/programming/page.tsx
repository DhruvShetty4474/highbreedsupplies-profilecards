import { requireAdminPage } from "@/lib/auth";
import { ProgrammingWorkbench } from "@/components/admin/programming-workbench";
import { fetchAllCards } from "@/lib/data";
import { ProgrammingHelp } from "@/components/admin/programming-help";
import { PageHeader, btnPrimary } from "@/components/admin/page-header";
import Link from "next/link";

export const metadata = { title: "NFC Programming" };

export default async function AdminProgrammingPage() {
  const me = await requireAdminPage();
  const cards = await fetchAllCards();

  return (
    <main className="space-y-5">
      <PageHeader
        title="NFC programming"
        sub="Pick a card, copy its link and write it onto the chip with your NFC writer app. Cards stay unclaimed until a customer activates and pays."
      >
        <ProgrammingHelp />
      </PageHeader>
      <div className="animate-fade-up [animation-delay:60ms]">
        {cards.length === 0 ? (
          <div className="rounded-xl border border-dashed border-hb-sand bg-white px-6 py-12 text-center">
            <p className="font-display text-xl text-hb-ink">No cards to program yet</p>
            <p className="mx-auto mt-2 max-w-md text-sm text-stone-500">
              Card links are created in Card inventory. Create a batch there, then come back here to write each card.
            </p>
            <Link href="/admin/cards" className={`${btnPrimary} mt-5`}>
              Go to Card inventory
            </Link>
          </div>
        ) : (
          <ProgrammingWorkbench cards={cards} canVerify={me.role === "superadmin"} />
        )}
      </div>
    </main>
  );
}
