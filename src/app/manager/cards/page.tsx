import { and, eq, isNull } from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";
import { ManagerCardList, type ManagerCard } from "@/components/manager/card-list";
import { ManagerFilter } from "@/components/manager/manager-filter";
import { getDb, schema } from "@/db";
import { requireManagerPage } from "@/lib/auth";
import { releaseExpiredReservations } from "@/lib/cards";
import { fetchManagers } from "@/lib/data";
import { isAdminRole } from "@/lib/roles";

export const metadata = { title: "Manager · Cards" };
export const dynamic = "force-dynamic";

/** Cards allotted to this manager (admins: all, or one manager via ?m=). No links/tokens shown. */
export default async function ManagerCardsPage({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const me = await requireManagerPage();
  const admin = isAdminRole(me.role);
  const { m = "" } = await searchParams;
  const db = getDb();
  await releaseExpiredReservations(db);
  const mgr = alias(schema.profiles, "mgr");
  const scope = !admin
    ? eq(schema.cards.manager_id, me.user_id)
    : m === "none"
      ? isNull(schema.cards.manager_id)
      : m
        ? eq(schema.cards.manager_id, m)
        : undefined;

  const [rows, managers] = await Promise.all([
    db
      .select({
        card_id: schema.cards.card_id,
        status: schema.cards.status,
        activated_at: schema.cards.activated_at,
        code_hash: schema.cards.manager_code_hash,
        customer: schema.profiles.full_name,
        customer_username: schema.profiles.username,
        manager: mgr.full_name,
      })
      .from(schema.cards)
      .leftJoin(schema.profiles, eq(schema.profiles.user_id, schema.cards.user_id))
      .leftJoin(mgr, eq(mgr.user_id, schema.cards.manager_id))
      .where(and(isNull(schema.cards.deleted_at), scope))
      .orderBy(schema.cards.card_id)
      .limit(2000),
    admin ? fetchManagers() : Promise.resolve([]),
  ]);

  const cards: ManagerCard[] = rows.map((r) => ({
    card_id: r.card_id,
    status: r.status,
    activated_at: r.activated_at,
    customer: r.customer || (r.customer_username ? `@${r.customer_username}` : null),
    manager: r.manager,
    has_code: Boolean(r.code_hash),
  }));

  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-hb-leaf">
        {admin ? "Admin · all managers" : "Manager"}
      </p>
      <h1 className="mt-1 font-display text-4xl text-hb-ink">Card inventory</h1>
      {me.role === "superadmin" ? (
        <p className="mt-2 max-w-2xl text-sm text-hb-leaf">
          {admin ? "Every card and its manager." : "The cards the admin allotted to you."} Search by card
          number, tap a card, and generate a one-time activation code once the customer has paid you.
        </p>
      ) : null}
      {admin ? (
        <div className="mt-4">
          <ManagerFilter managers={managers} value={m} />
        </div>
      ) : null}
      <div className="mt-6">
        <ManagerCardList cards={cards} showManager={admin} />
      </div>
    </div>
  );
}
