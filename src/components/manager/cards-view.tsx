import { and, eq, isNull } from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";
import { ManagerCardList, type ManagerCard } from "@/components/manager/card-list";
import { getDb, schema } from "@/db";
import { releaseExpiredReservations } from "@/lib/cards";

/** Card inventory for one manager, "none" (unassigned) or null (all). Shared by /manager/cards and the admin hub. */
export async function ManagerCardsView({ admin, managerId }: { admin: boolean; managerId: string | null }) {
  const db = getDb();
  await releaseExpiredReservations(db);
  const mgr = alias(schema.profiles, "mgr");
  const scope =
    managerId === "none"
      ? isNull(schema.cards.manager_id)
      : managerId
        ? eq(schema.cards.manager_id, managerId)
        : undefined;

  const [rows] = await Promise.all([
    db
      .select({
        card_id: schema.cards.card_id,
        status: schema.cards.status,
        activated_at: schema.cards.activated_at,
        code_at: schema.cards.manager_code_at,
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
  ]);

  const cards: ManagerCard[] = rows.map((r) => ({
    card_id: r.card_id,
    status: r.status,
    activated_at: r.activated_at,
    customer: r.customer || (r.customer_username ? `@${r.customer_username}` : null),
    manager: r.manager,
    has_code: Boolean(r.code_at),
  }));

  return <ManagerCardList cards={cards} showManager={admin} />;
}
