import { liveActivationCode } from "@/lib/card-code";
import { requireAdminPage } from "@/lib/auth";
import { BatchGenerator } from "@/components/admin/batch-generator";
import { ReassignRange } from "@/components/admin/reassign-range";
import { AdminCardTable, type AdminCardRow } from "@/components/admin/admin-card-table";
import { BatchManagerSelect } from "@/components/admin/batch-manager-select";
import { BatchQrButton } from "@/components/admin/batch-qr-button";
import { fetchAllCards, fetchBatches, fetchManagers } from "@/lib/data";
import { getDb } from "@/db";
import { releaseExpiredReservations } from "@/lib/cards";
import type { ProgrammingStatus } from "@/lib/types";
import { FileDown } from "lucide-react";
import { NumberStrip, PageHeader, SectionTitle } from "@/components/admin/page-header";

export const metadata = { title: "Card inventory" };

const programmingLabel: Record<ProgrammingStatus, string> = {
  UNPROGRAMMED: "chip not written",
  PROGRAMMED: "chip verified",
  FAILED: "chip verify failed",
};

export default async function AdminCardsPage() {
  const me = await requireAdminPage();
  const superAdmin = me.role === "superadmin";
  await releaseExpiredReservations(getDb());
  const [cards, batches, managers] = await Promise.all([fetchAllCards(), fetchBatches(), fetchManagers()]);

  const batchLabel = new Map(batches.map((b) => [b.batch_id, b.label]));
  const rows: AdminCardRow[] = cards.map((c) => ({
    card_id: c.card_id,
    status: c.status,
    owner_name: c.owner_name ?? null,
    batch_label: batchLabel.get(c.batch_id ?? "") ?? null,
    manager_id: c.manager_id ?? null,
    // Hidden once used or expired (Settings → "Activation code valid for").
    code: liveActivationCode(c),
    code_expires_at: c.code_expires_at ?? null,
    // Technical details only for the super admin.
    ...(superAdmin ? { token: c.public_token, programming: programmingLabel[c.programming_status] } : {}),
  }));
  const n = (s: string) => cards.filter((c) => c.status === s).length;
  const stats = [
    ["Total", cards.length],
    ["Active", n("ACTIVE")],
    ["Not active", n("UNCLAIMED")],
    ["Awaiting payment", n("RESERVED")],
    ["Deactivated", n("BLOCKED")],
  ] as const;

  return (
    <main className="space-y-6">
      <PageHeader title="Card inventory" sub="Create cards, give a series to a manager, and track every card from blank to active" />

      <NumberStrip items={stats.map(([label, value]) => ({ label, value: value.toLocaleString("en-IN") }))} />

      <section className="grid animate-fade-up items-start gap-5 xl:grid-cols-2">
        <div>
          <SectionTitle>Create cards</SectionTitle>
          <BatchGenerator managers={managers} />
        </div>
        <div>
          <SectionTitle>Assign a series to a manager</SectionTitle>
          <ReassignRange managers={managers} />
        </div>
      </section>

      {batches.length ? (
        <section className="animate-fade-up">
          <SectionTitle aside={`${batches.length} ${batches.length === 1 ? "batch" : "batches"}`}>Batches</SectionTitle>
          <ul className="divide-y divide-hb-sand/60 rounded-xl border border-hb-sand/80 bg-white">
            {batches.map((b) => (
              <li key={b.batch_id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm sm:px-5">
                <div className="min-w-0">
                  <p className="font-medium text-hb-ink">{b.label}</p>
                  <p className="text-xs tabular-nums text-stone-500">
                    {b.quantity} card{b.quantity === 1 ? "" : "s"} · {b.created_at.slice(0, 10)}
                    {superAdmin ? ` · ${b.batch_id}` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <BatchManagerSelect batchId={b.batch_id} managerId={b.manager_id ?? null} managers={managers} />
                  <BatchQrButton batchId={b.batch_id} />
                  <a
                    href={`/api/admin/batches/${b.batch_id}/export`}
                    className="hb-focus inline-flex h-9 items-center gap-1.5 rounded-lg border border-hb-sand bg-white px-3 text-xs font-semibold text-hb-forest transition-colors hover:bg-hb-fog"
                  >
                    <FileDown className="h-4 w-4" /> CSV
                  </a>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="animate-fade-up">
        <SectionTitle>Cards</SectionTitle>
        <AdminCardTable cards={rows} managers={managers} isSuperAdmin={superAdmin} />
      </section>
    </main>
  );
}
