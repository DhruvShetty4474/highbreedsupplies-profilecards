/**
 * Customer referrals + yearly plan.
 *
 * - A customer shares /register?ref=<username>. The new customer's profile
 *   keeps `referrer_id` (set once, at signup).
 * - When the referred customer's FIRST order is paid, the referrer earns
 *   `referral_reward_inr` as credit (EARN row, unique per referred customer).
 * - Credit is only used when the customer asks for it at renewal, capped at
 *   `referral_max_credit_percent` of the price (REDEEM row, unique per order).
 */
import { and, eq, isNull, ne, sql } from "drizzle-orm";
import type { DB } from "@/db";
import * as schema from "@/db/schema";
import { getSettings } from "@/lib/settings";

const DAY = 24 * 60 * 60 * 1000;

/** Credit (paise) that may be used on one payment. Never more than the balance or the price. */
export function usableCredit(balancePaise: number, pricePaise: number, maxPercent: number) {
  if (balancePaise <= 0 || pricePaise <= 0 || maxPercent <= 0) return 0;
  const cap = Math.floor((pricePaise * Math.min(maxPercent, 100)) / 100);
  return Math.max(0, Math.min(balancePaise, cap, pricePaise));
}

/** New end date: renewing early adds to the current end, renewing late starts today. */
export function extendedPlanEnd(current: string | null, days: number, now = Date.now()) {
  const from = current ? Math.max(new Date(current).getTime() || 0, now) : now;
  return new Date(from + days * DAY).toISOString();
}

export async function creditBalance(db: DB, userId: string) {
  const row = await db
    .select({ n: sql<number>`coalesce(sum(${schema.referralLedger.amount_paise}), 0)` })
    .from(schema.referralLedger)
    .where(eq(schema.referralLedger.user_id, userId))
    .get();
  return Number(row?.n ?? 0);
}

export async function referralHistory(db: DB, userId: string) {
  return db
    .select({
      id: schema.referralLedger.id,
      kind: schema.referralLedger.kind,
      amount_paise: schema.referralLedger.amount_paise,
      created_at: schema.referralLedger.created_at,
      name: schema.profiles.full_name,
    })
    .from(schema.referralLedger)
    .leftJoin(schema.profiles, eq(schema.profiles.user_id, schema.referralLedger.referred_user_id))
    .where(eq(schema.referralLedger.user_id, userId))
    .orderBy(sql`${schema.referralLedger.created_at} desc`)
    .limit(50);
}

/** People this customer referred (registered with their link). */
export async function referredCount(db: DB, userId: string) {
  const row = await db
    .select({ n: sql<number>`count(*)` })
    .from(schema.profiles)
    .where(and(eq(schema.profiles.referrer_id, userId), isNull(schema.profiles.deleted_at)))
    .get();
  return Number(row?.n ?? 0);
}

/** A valid referrer for a new signup: an existing, non-deleted customer. */
export async function findReferrer(db: DB, username: string | null | undefined) {
  const u = username?.trim().toLowerCase();
  if (!u || !/^[a-z0-9_]{3,32}$/.test(u)) return null;
  const row = await db
    .select({ user_id: schema.profiles.user_id })
    .from(schema.profiles)
    .where(
      and(eq(schema.profiles.username, u), eq(schema.profiles.role, "client"), isNull(schema.profiles.deleted_at))
    )
    .get();
  return row?.user_id ?? null;
}

/** Set once: never overwrites an existing referrer, never yourself. */
export async function setReferrer(db: DB, userId: string, referrerId: string) {
  if (userId === referrerId) return;
  await db
    .update(schema.profiles)
    .set({ referrer_id: referrerId })
    .where(and(eq(schema.profiles.user_id, userId), isNull(schema.profiles.referrer_id)));
}

/**
 * After an order is paid: if it is the customer's first paid order and someone
 * referred them, credit the referrer. Safe to call twice (unique index).
 */
export async function earnReferral(db: DB, order: { id: string; user_id: string | null }) {
  if (!order.user_id) return;
  const { referral_reward_inr } = await getSettings(db);
  if (referral_reward_inr <= 0) return;

  const me = await db
    .select({ referrer_id: schema.profiles.referrer_id })
    .from(schema.profiles)
    .where(eq(schema.profiles.user_id, order.user_id))
    .get();
  const referrerId = me?.referrer_id;
  if (!referrerId || referrerId === order.user_id) return;

  const earlier = await db
    .select({ id: schema.orders.id })
    .from(schema.orders)
    .where(
      and(eq(schema.orders.user_id, order.user_id), eq(schema.orders.status, "PAID"), ne(schema.orders.id, order.id))
    )
    .get();
  if (earlier) return; // only the first payment counts

  const referrer = await db
    .select({ user_id: schema.profiles.user_id })
    .from(schema.profiles)
    .where(and(eq(schema.profiles.user_id, referrerId), isNull(schema.profiles.deleted_at)))
    .get();
  if (!referrer) return;

  await db
    .insert(schema.referralLedger)
    .values({
      id: `rl_${crypto.randomUUID().replace(/-/g, "").slice(0, 20)}`,
      user_id: referrerId,
      kind: "EARN",
      amount_paise: Math.round(referral_reward_inr * 100),
      referred_user_id: order.user_id,
      order_id: order.id,
    })
    .onConflictDoNothing();
}

/**
 * Hold credit for an order. Inserted first, then the balance is re-checked so
 * two orders at once can't both spend the same credit.
 */
export async function reserveCredit(db: DB, userId: string, orderId: string, amountPaise: number) {
  if (amountPaise <= 0) return true;
  await db.insert(schema.referralLedger).values({
    id: `rl_${crypto.randomUUID().replace(/-/g, "").slice(0, 20)}`,
    user_id: userId,
    kind: "REDEEM",
    amount_paise: -amountPaise,
    order_id: orderId,
  });
  if ((await creditBalance(db, userId)) < 0) {
    await releaseCredit(db, orderId);
    return false;
  }
  return true;
}

export async function releaseCredit(db: DB, orderId: string) {
  await db
    .delete(schema.referralLedger)
    .where(and(eq(schema.referralLedger.kind, "REDEEM"), eq(schema.referralLedger.order_id, orderId)));
}

/** Push the customer's plan end forward by `plan_days` (from today if it already ended). */
export async function extendPlan(db: DB, userId: string) {
  const { plan_days } = await getSettings(db);
  const p = await db
    .select({ plan_expires_at: schema.profiles.plan_expires_at })
    .from(schema.profiles)
    .where(eq(schema.profiles.user_id, userId))
    .get();
  if (!p) return;
  await db
    .update(schema.profiles)
    .set({ plan_expires_at: extendedPlanEnd(p.plan_expires_at, plan_days), updated_at: new Date().toISOString() })
    .where(eq(schema.profiles.user_id, userId));
}
