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
    <main className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-hb-leaf">Admin</p>
          <h1 className="mt-1 font-display text-4xl text-hb-ink">Card inventory</h1>
        </div>
      </header>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {stats.map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-hb-sand/80 bg-white px-4 py-3 shadow-soft">
            <p className="text-xs text-hb-leaf">{label}</p>
            <p className="mt-1 font-display text-3xl text-hb-ink">{value}</p>
          </div>
        ))}
      </section>

      <section className="grid items-start gap-6 xl:grid-cols-2">
        <div>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-[0.14em] text-hb-leaf">Create cards</h2>
          <BatchGenerator managers={managers} />
        </div>
        <div>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-[0.14em] text-hb-leaf">Assign a series</h2>
          <ReassignRange managers={managers} />
        </div>
      </section>

      {batches.length ? (
        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-[0.14em] text-hb-leaf">Batches</h2>
          <ul className="divide-y divide-hb-sand/70 overflow-hidden rounded-3xl border border-hb-sand/80 bg-white shadow-soft">
            {batches.map((b) => (
              <li key={b.batch_id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm">
                <div className="min-w-0">
                  <p className="font-semibold text-hb-ink">{b.label}</p>
                  <p className="text-xs text-hb-leaf">
                    {b.quantity} card{b.quantity === 1 ? "" : "s"} · {b.created_at.slice(0, 10)}
                    {superAdmin ? ` · ${b.batch_id}` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <BatchManagerSelect batchId={b.batch_id} managerId={b.manager_id ?? null} managers={managers} />
                  <BatchQrButton batchId={b.batch_id} />
                  <a href={`/api/admin/batches/${b.batch_id}/export`} className="text-xs font-semibold text-hb-action">
                    Export CSV
                  </a>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-[0.14em] text-hb-leaf">Cards</h2>
        <AdminCardTable cards={rows} managers={managers} isSuperAdmin={superAdmin} />
      </section>
    </main>
  );
}
