import { and, desc, eq, isNull } from "drizzle-orm";
import type { DB } from "@/db";
import * as schema from "@/db/schema";
import { creditBalance, releaseCredit, reserveCredit, usableCredit } from "@/lib/referrals";
import { getSettings } from "@/lib/settings";

/** Razorpay can't take ₹0: at least ₹1 is always paid. */
const MIN_PAYABLE_PAISE = 100;

export type RenewalQuote = {
  pricePaise: number;
  balancePaise: number;
  /** Most credit this renewal may use (only if the customer ticks the box). */
  usablePaise: number;
  gstRateBp: number;
};

export async function renewalQuote(db: DB, userId: string): Promise<RenewalQuote> {
  const s = await getSettings(db);
  const pricePaise = Math.round(s.card_price_inr * 100);
  const balancePaise = await creditBalance(db, userId);
  const usablePaise = Math.min(
    usableCredit(balancePaise, pricePaise, s.referral_max_credit_percent),
    Math.max(0, pricePaise - MIN_PAYABLE_PAISE)
  );
  return { pricePaise, balancePaise, usablePaise, gstRateBp: Math.round(s.gst_rate_percent * 100) };
}

export type RenewalResult =
  | { ok: true; order: typeof schema.orders.$inferSelect }
  | { ok: false; status: number; error: string };

/**
 * Create a RENEWAL order for the customer's active card. Older unpaid renewal
 * orders are cancelled and their credit released first, so retrying is safe.
 * The amount and credit are worked out here, never taken from the browser.
 */
export async function openRenewal(db: DB, userId: string, useCredit: boolean): Promise<RenewalResult> {
  const card = await db
    .select({ card_id: schema.cards.card_id, manager_id: schema.cards.manager_id })
    .from(schema.cards)
    .where(and(eq(schema.cards.user_id, userId), eq(schema.cards.status, "ACTIVE"), isNull(schema.cards.deleted_at)))
    .get();
  if (!card) return { ok: false, status: 409, error: "You need an active HighCard to renew." };

  const old = await db
    .select({ id: schema.orders.id })
    .from(schema.orders)
    .where(
      and(eq(schema.orders.user_id, userId), eq(schema.orders.kind, "RENEWAL"), eq(schema.orders.status, "PENDING"))
    )
    .all();
  const now = new Date().toISOString();
  for (const o of old) {
    await db.update(schema.orders).set({ status: "CANCELLED", updated_at: now }).where(eq(schema.orders.id, o.id));
    await releaseCredit(db, o.id);
  }

  const q = await renewalQuote(db, userId);
  if (q.pricePaise <= 0) return { ok: false, status: 503, error: "Payments are not set up yet. Please contact support." };
  const credit = useCredit ? q.usablePaise : 0;

  // Billing details from the last paid order (the invoice needs them).
  const last = await db
    .select()
    .from(schema.orders)
    .where(and(eq(schema.orders.user_id, userId), eq(schema.orders.status, "PAID")))
    .orderBy(desc(schema.orders.paid_at))
    .get();
  const prof = await db
    .select({ full_name: schema.profiles.full_name, email: schema.profiles.email, phone: schema.profiles.phone })
    .from(schema.profiles)
    .where(eq(schema.profiles.user_id, userId))
    .get();

  const order = await db
    .insert(schema.orders)
    .values({
      id: `ord_${crypto.randomUUID().replace(/-/g, "").slice(0, 20)}`,
      user_id: userId,
      card_id: card.card_id,
      manager_id: card.manager_id,
      kind: "RENEWAL",
      method: "UPI",
      amount_paise: q.pricePaise - credit,
      credit_paise: credit,
      gst_rate_bp: q.gstRateBp,
      customer_name: last?.customer_name || prof?.full_name || "",
      customer_phone: last?.customer_phone || prof?.phone || "",
      customer_email: last?.customer_email || prof?.email || "",
      customer_gstin: last?.customer_gstin ?? null,
      customer_address: last?.customer_address ?? "",
      terms_accepted_at: now,
    })
    .returning()
    .get();

  if (credit > 0 && !(await reserveCredit(db, userId, order.id, credit))) {
    await db.update(schema.orders).set({ status: "CANCELLED" }).where(eq(schema.orders.id, order.id));
    return { ok: false, status: 409, error: "Your credit changed. Refresh and try again." };
  }
  return { ok: true, order };
}
