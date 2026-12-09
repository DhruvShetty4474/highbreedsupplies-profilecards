import { ManagerCardsView } from "@/components/manager/cards-view";

export const metadata = { title: "Managers · Cards" };

export default async function HubCardsPage({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const { m } = await searchParams;
  return (
    <div className="space-y-3">
      <p className="text-xs text-hb-leaf">Current stock. The date range doesn&apos;t apply to cards.</p>
      <ManagerCardsView admin managerId={m || null} />
    </div>
  );
}
