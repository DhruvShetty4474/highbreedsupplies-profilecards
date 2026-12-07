import { RequestActions } from "@/components/admin/request-actions";
import { getDb } from "@/db";
import { requireAdminPage } from "@/lib/auth";
import { listCodeRequests } from "@/lib/code-requests";

export const metadata = { title: "Requests" };
export const dynamic = "force-dynamic";

const when = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" })
    : "";

const TONE = {
  PENDING: "bg-orange-50 text-orange-800 ring-orange-200",
  APPROVED: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  REJECTED: "bg-red-50 text-red-700 ring-red-200",
} as const;

/** Managers' requests for another activation code (after their 2 per card). */
export default async function RequestsPage() {
  await requireAdminPage();
  const rows = await listCodeRequests(getDb());
  const pending = rows.filter((r) => r.status === "PENDING");
  const done = rows.filter((r) => r.status !== "PENDING");

  const Row = ({ r }: { r: (typeof rows)[number] }) => (
    <li className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
      <div className="min-w-0">
        <p className="font-semibold text-hb-ink">
          <span className="font-mono">{r.card_id}</span>
          <span className="font-normal text-hb-leaf"> · {r.manager || `@${r.manager_username}`}</span>
        </p>
        <p className="text-xs text-hb-leaf">
          Asked {when(r.created_at)} · {r.generations} code{r.generations === 1 ? "" : "s"} generated so far
          {r.decided_at ? ` · ${r.status.toLowerCase()} by ${r.decided_by ?? "admin"} ${when(r.decided_at)}` : ""}
        </p>
      </div>
      {r.status === "PENDING" ? (
        <RequestActions id={r.id} />
      ) : (
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${TONE[r.status]}`}>
          {r.status === "APPROVED" ? "Approved" : "Rejected"}
        </span>
      )}
    </li>
  );

  return (
    <div className="space-y-8">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-hb-leaf">Admin</p>
        <h1 className="mt-1 font-display text-4xl text-hb-ink">Code requests</h1>
      </header>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-[0.14em] text-hb-leaf">
          Waiting for approval ({pending.length})
        </h2>
        {pending.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-hb-sand bg-white p-6 text-sm text-hb-leaf">Nothing to approve.</p>
        ) : (
          <ul className="divide-y divide-hb-sand/70 rounded-2xl border border-hb-sand/80 bg-white shadow-soft">
            {pending.map((r) => <Row key={r.id} r={r} />)}
          </ul>
        )}
      </section>

      {done.length ? (
        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-[0.14em] text-hb-leaf">History</h2>
          <ul className="divide-y divide-hb-sand/70 rounded-2xl border border-hb-sand/80 bg-white shadow-soft">
            {done.map((r) => <Row key={r.id} r={r} />)}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
