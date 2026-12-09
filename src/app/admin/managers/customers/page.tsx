import { ManagerCustomersView } from "@/components/manager/customers-view";
import { parseRange } from "@/lib/date-range";

export const metadata = { title: "Managers · Customers" };

export default async function HubCustomersPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const q = await searchParams;
  const range = parseRange(q);
  return (
    <div className="space-y-3">
      {range.preset !== "all" ? <p className="text-xs text-hb-leaf">Customers who joined: {range.label}.</p> : null}
      <ManagerCustomersView admin managerId={q.m || null} range={range} />
    </div>
  );
}
