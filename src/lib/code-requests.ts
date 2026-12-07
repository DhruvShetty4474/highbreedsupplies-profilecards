import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";
import type { DB } from "@/db";
import * as schema from "@/db/schema";
import { getConfig } from "@/config";
import { actionEmail, sendEmail } from "@/lib/email";

/** Email every admin / super admin that a manager wants another activation code. */
export async function notifyAdminsOfCodeRequest(db: DB, cardId: string, managerId: string) {
  const [admins, mgr] = await Promise.all([
    db
      .select({ email: schema.profiles.email })
      .from(schema.profiles)
      .where(and(inArray(schema.profiles.role, ["admin", "superadmin"]), isNull(schema.profiles.deleted_at))),
    db
      .select({ name: schema.profiles.full_name, username: schema.profiles.username })
      .from(schema.profiles)
      .where(eq(schema.profiles.user_id, managerId))
      .get(),
  ]);
  const url = `${getConfig().APP_URL.replace(/\/$/, "")}/admin/requests`;
  const who = mgr?.name || `@${mgr?.username ?? "manager"}`;
  for (const a of admins) {
    if (!a.email) continue;
    await sendEmail(
      actionEmail({
        to: a.email,
        subject: `Approval needed: activation code for ${cardId}`,
        intro: `${who} has used both activation codes for card ${cardId} and is asking for another one.`,
        cta: "Review request",
        url,
        outro: "Approve to let the manager generate one more code for this card.",
      })
    ).catch(() => undefined);
  }
}

export async function pendingRequestCount(db: DB) {
  const rows = await db
    .select({ id: schema.codeRequests.id })
    .from(schema.codeRequests)
    .where(eq(schema.codeRequests.status, "PENDING"));
  return rows.length;
}

export async function listCodeRequests(db: DB) {
  const mgr = alias(schema.profiles, "mgr");
  const by = alias(schema.profiles, "by");
  return db
    .select({
      id: schema.codeRequests.id,
      card_id: schema.codeRequests.card_id,
      status: schema.codeRequests.status,
      created_at: schema.codeRequests.created_at,
      decided_at: schema.codeRequests.decided_at,
      manager: mgr.full_name,
      manager_username: mgr.username,
      decided_by: by.full_name,
      generations: schema.cards.code_generations,
    })
    .from(schema.codeRequests)
    .leftJoin(mgr, eq(mgr.user_id, schema.codeRequests.manager_id))
    .leftJoin(by, eq(by.user_id, schema.codeRequests.decided_by))
    .leftJoin(schema.cards, eq(schema.cards.card_id, schema.codeRequests.card_id))
    .orderBy(desc(schema.codeRequests.created_at))
    .limit(200);
}

/** Approve → the manager gets one more generation for that card. Reject → nothing changes. */
export async function decideCodeRequest(
  db: DB,
  id: string,
  approve: boolean,
  adminId: string
): Promise<boolean> {
  const req = await db.select().from(schema.codeRequests).where(eq(schema.codeRequests.id, id)).get();
  if (!req || req.status !== "PENDING") return false;
  const now = new Date().toISOString();
  await db
    .update(schema.codeRequests)
    .set({ status: approve ? "APPROVED" : "REJECTED", decided_by: adminId, decided_at: now })
    .where(and(eq(schema.codeRequests.id, id), eq(schema.codeRequests.status, "PENDING")));
  if (approve) {
    const card = await db
      .select({ extra: schema.cards.code_extra_allowed })
      .from(schema.cards)
      .where(eq(schema.cards.card_id, req.card_id))
      .get();
    await db
      .update(schema.cards)
      .set({ code_extra_allowed: (card?.extra ?? 0) + 1, updated_at: now })
      .where(eq(schema.cards.card_id, req.card_id));
  }
  return true;
}
