import { ManagerPaymentsView } from "@/components/manager/payments-view";
import { parseRange } from "@/lib/date-range";

export const metadata = { title: "Managers · Payments" };

export default async function HubPaymentsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const q = await searchParams;
  const range = parseRange(q);
  return (
    <div className="space-y-2">
      {range.preset !== "all" ? (
        <p className="text-xs text-hb-leaf">Paid &amp; invoiced: {range.label}. Cash waiting shows everything still open.</p>
      ) : null}
      <ManagerPaymentsView admin managerId={q.m || null} range={range} showStats={false} />
    </div>
  );
}
