import { requireAdminPage } from "@/lib/auth";
import { BatchGenerator } from "@/components/admin/batch-generator";
import { CardRowActions } from "@/components/admin/card-row-actions";
import { CardManagerSelect } from "@/components/admin/card-manager-select";
import { ReassignRange } from "@/components/admin/reassign-range";
import { Badge } from "@/components/ui/badge";
import { fetchAllCards, fetchBatches, fetchManagers } from "@/lib/data";
import { getDb } from "@/db";
import { releaseExpiredReservations } from "@/lib/cards";
import { BatchManagerSelect } from "@/components/admin/batch-manager-select";
import type { ProgrammingStatus } from "@/lib/types";

export const metadata = { title: "Admin Cards" };

function toneFor(status: string) {
  if (status === "ACTIVE") return "success" as const;
  if (status === "BLOCKED") return "danger" as const;
  return "warn" as const;
}

const STATUS_LABEL: Record<string, string> = {
  UNCLAIMED: "Not active",
  RESERVED: "Awaiting payment",
  ACTIVE: "Active",
  BLOCKED: "Deactivated",
};

const programmingLabel: Record<ProgrammingStatus, string> = {
  UNPROGRAMMED: "not written",
  PROGRAMMED: "NFC verified",
  FAILED: "NFC verify failed",
};

export default async function AdminCardsPage() {
  const me = await requireAdminPage();
  await releaseExpiredReservations(getDb());
  const [cards, batches, managers] = await Promise.all([
    fetchAllCards(),
    fetchBatches(),
    fetchManagers(),
  ]);

  const batchLabel = new Map(batches.map((b) => [b.batch_id, b.label]));

  return (
    <main>
      <h1 className="font-display text-4xl text-hb-ink">Card inventory</h1>
      {me.role === "superadmin" ? (
        <p className="mt-2 text-sm text-hb-leaf">
          Generate unprogrammed batches for physical printing and factory NFC
          write jobs. Print each card&apos;s activation code (shown next to the
          card ID, and in the CSV) inside its packaging, not on the card itself.
          Unpaid reservations are released automatically after 7 days.
        </p>
      ) : null}

      <div className="mt-6">
        <BatchGenerator managers={managers} />
      </div>

      <ReassignRange managers={managers} />

      {batches.length ? (
        <section className="mt-8 overflow-hidden rounded-[28px] border border-white/70 bg-white/90 shadow-soft">
          <div className="border-b border-hb-sand px-4 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-hb-leaf">
            Batches
          </div>
          <ul className="divide-y divide-hb-sand/70">
            {batches.map((b) => (
              <li
                key={b.batch_id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-hb-ink">{b.label}</p>
                  <p className="text-xs text-hb-leaf">
                    {b.batch_id} · {b.quantity} cards · {b.created_at.slice(0, 10)}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <BatchManagerSelect
                    batchId={b.batch_id}
                    managerId={b.manager_id ?? null}
                    managers={managers}
                  />
                  <a
                    href={`/api/admin/batches/${b.batch_id}/export`}
                    className="text-xs font-semibold text-hb-action"
                  >
                    Export CSV
                  </a>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="mt-8 overflow-hidden rounded-[28px] border border-white/70 bg-white/90 shadow-soft">
        <div className="grid grid-cols-[1fr_auto] gap-3 border-b border-hb-sand px-4 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-hb-leaf md:grid-cols-[1fr_auto_auto]">
          <span>Card</span>
          <span>Status</span>
          <span className="hidden md:block">Actions</span>
        </div>
        <ul className="divide-y divide-hb-sand/70">
          {cards.map((card) => (
            <li
              key={card.card_id}
              className="grid grid-cols-[1fr_auto] items-center gap-3 px-4 py-3 text-sm md:grid-cols-[1fr_auto_auto]"
            >
              <div className="min-w-0">
                <p className="font-semibold text-hb-ink">
                  {card.card_id}
                  {card.activation_code ? (
                    <span
                      title={card.activated_at ? "Code used — no longer valid" : "Activation code"}
                      className={`ml-2 rounded bg-hb-mist px-1.5 py-0.5 font-mono text-xs tracking-wider text-hb-forest ${card.activated_at ? "line-through opacity-60" : ""}`}
                    >
                      {card.activation_code}
                    </span>
                  ) : null}
                  {card.activated_at ? (
                    <span className="ml-2 text-[10px] font-semibold uppercase tracking-wider text-hb-leaf">code used</span>
                  ) : null}
                  {card.manager_code_at && !card.activated_at ? (
                    <span
                      title="A manager generated a new code: the code printed in the packaging no longer works."
                      className="ml-2 rounded bg-orange-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-orange-800"
                    >
                      new code · printed code invalid
                    </span>
                  ) : null}
                  {card.owner_name ? (
                    <span className="ml-2 font-normal text-hb-forest">· {card.owner_name}</span>
                  ) : null}
                </p>
                <p className="truncate text-xs text-hb-leaf">
                  {card.public_token} · {programmingLabel[card.programming_status]}
                </p>
                <p className="mt-0.5 truncate text-xs text-hb-forest/80">
                  <span className="font-semibold">Batch:</span>{" "}
                  {batchLabel.get(card.batch_id ?? "") ?? "—"}
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-hb-forest/80">Manager:</span>
                  <CardManagerSelect
                    cardId={card.card_id}
                    managerId={card.manager_id ?? null}
                    managers={managers}
                  />
                </div>
              </div>
              <Badge tone={toneFor(card.status)}>{STATUS_LABEL[card.status] ?? card.status}</Badge>
              <div className="col-span-2 md:col-span-1">
                <CardRowActions cardId={card.card_id} status={card.status} isSuperAdmin={me.role === "superadmin"} />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
