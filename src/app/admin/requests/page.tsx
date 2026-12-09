import { RequestActions } from "@/components/admin/request-actions";
import { getDb } from "@/db";
import { requireAdminPage } from "@/lib/auth";
import { listCodeRequests } from "@/lib/code-requests";
import { PageHeader, SectionTitle } from "@/components/admin/page-header";

export const metadata = { title: "Requests" };
export const dynamic = "force-dynamic";

const when = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" })
    : "";

const DOT = { PENDING: "bg-amber-500", APPROVED: "bg-hb-leaf", REJECTED: "bg-hb-danger" } as const;

/** Managers' requests for another activation code (after their 2 per card). */
export default async function RequestsPage() {
  await requireAdminPage();
  const rows = await listCodeRequests(getDb());
  const pending = rows.filter((r) => r.status === "PENDING");
  const done = rows.filter((r) => r.status !== "PENDING");

  const Row = ({ r }: { r: (typeof rows)[number] }) => (
    <li className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5">
      <div className="min-w-0">
        <p className="text-sm text-hb-ink">
          <span className="font-mono font-semibold">{r.card_id}</span>
          <span className="text-stone-500"> · {r.manager || `@${r.manager_username}`}</span>
        </p>
        <p className="mt-0.5 text-xs text-stone-500">
          Asked {when(r.created_at)} · {r.generations} code{r.generations === 1 ? "" : "s"} generated so far
          {r.decided_at ? ` · ${r.status.toLowerCase()} by ${r.decided_by ?? "admin"} ${when(r.decided_at)}` : ""}
        </p>
      </div>
      {r.status === "PENDING" ? (
        <RequestActions id={r.id} />
      ) : (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600">
          <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${DOT[r.status]}`} />
          {r.status === "APPROVED" ? "Approved" : "Rejected"}
        </span>
      )}
    </li>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Code requests"
        sub="Managers ask here when they have used their free activation codes for a card and need another one"
      />

      <section className="animate-fade-up">
        <SectionTitle aside={pending.length ? `${pending.length} waiting` : undefined}>Waiting for approval</SectionTitle>
        {pending.length === 0 ? (
          <p className="rounded-xl border border-dashed border-hb-sand bg-white px-5 py-8 text-center text-sm text-stone-500">
            Nothing to approve
          </p>
        ) : (
          <ul className="divide-y divide-hb-sand/60 rounded-xl border border-hb-sand/80 bg-white">
            {pending.map((r) => <Row key={r.id} r={r} />)}
          </ul>
        )}
      </section>

      {done.length ? (
        <section className="animate-fade-up [animation-delay:60ms]">
          <SectionTitle aside={`${done.length} decided`}>History</SectionTitle>
          <ul className="divide-y divide-hb-sand/60 rounded-xl border border-hb-sand/80 bg-white">
            {done.map((r) => <Row key={r.id} r={r} />)}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
