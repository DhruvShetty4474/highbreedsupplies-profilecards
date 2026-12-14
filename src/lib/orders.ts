/**
 * Card activation orders: PENDING → PAID (UPI via Razorpay or CASH approved
 * by the manager with a one-time code). Pure functions over a Drizzle DB so
 * they run against in-memory SQLite in tests.
 *
 * Paying is the only way a card becomes ACTIVE for a customer.
 */
import { earnReferral, extendPlan } from "@/lib/referrals";
import { and, desc, eq, gte, inArray, isNull, lt, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";
import type { DB } from "@/db";
import * as schema from "@/db/schema";
import { claimCard, reserveSequence, rowsAffected } from "@/lib/cards";

export type Order = typeof schema.orders.$inferSelect;

export const CASH_CODE_TTL_MIN = 30;
export const CASH_CODE_MAX_ATTEMPTS = 5;

/** GST-inclusive amount → taxable value + tax, in paise. */
export function priceBreakup(amountPaise: number, gstRateBp: number) {
  const taxable = Math.round((amountPaise * 10_000) / (10_000 + gstRateBp));
  return { taxable, tax: amountPaise - taxable, total: amountPaise };
}

export function formatInr(paise: number) {
  return `₹${(paise / 100).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/** Indian financial year (April–March, IST): "2026-27". */
export function financialYear(d = new Date()) {
  const ist = new Date(d.getTime() + 5.5 * 3600_000);
  const y = ist.getUTCFullYear();
  const start = ist.getUTCMonth() >= 3 ? y : y - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, "0")}`;
}

/** The open order for this card + user, created on first visit. */
export async function openOrder(
  db: DB,
  opts: {
    userId: string;
    cardId: string;
    managerId: string | null;
    amountPaise: number;
    gstRateBp: number;
  }
): Promise<Order> {
  const existing = await db
    .select()
    .from(schema.orders)
    .where(
      and(
        eq(schema.orders.card_id, opts.cardId),
        eq(schema.orders.user_id, opts.userId),
        eq(schema.orders.status, "PENDING")
      )
    )
    .get();
  if (existing) return existing;
  return db
    .insert(schema.orders)
    .values({
      id: `ord_${crypto.randomUUID().replace(/-/g, "").slice(0, 20)}`,
      user_id: opts.userId,
      card_id: opts.cardId,
      manager_id: opts.managerId,
      amount_paise: opts.amountPaise,
      gst_rate_bp: opts.gstRateBp,
    })
    .returning()
    .get();
}

export type BillingDetails = {
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  customer_gstin: string | null;
  customer_address: string;
};

/** Save the payment form and record the chosen method (PENDING only). */
export async function saveCheckout(
  db: DB,
  orderId: string,
  userId: string,
  details: BillingDetails,
  method: "UPI" | "CASH"
) {
  const now = new Date().toISOString();
  const res = await db
    .update(schema.orders)
    .set({ ...details, method, terms_accepted_at: now, updated_at: now })
    .where(
      and(
        eq(schema.orders.id, orderId),
        eq(schema.orders.user_id, userId),
        eq(schema.orders.status, "PENDING")
      )
    )
    .run();
  return rowsAffected(res) === 1;
}

/**
 * PENDING → PAID exactly once (a webhook and the browser can both report
 * the same payment). Then: invoice number, card ACTIVE. Returns false if the
 * order was already paid or doesn't exist.
 */
export async function markOrderPaid(
  db: DB,
  orderId: string,
  payment:
    | { method: "UPI"; razorpayPaymentId: string }
    | { method: "CASH"; approvedBy: string | null }
) {
  const now = new Date().toISOString();
  const res = await db
    .update(schema.orders)
    .set({
      status: "PAID",
      method: payment.method,
      paid_at: now,
      updated_at: now,
      cash_code_hash: null,
      ...(payment.method === "UPI"
        ? { razorpay_payment_id: payment.razorpayPaymentId }
        : { cash_approved_by: payment.approvedBy }),
    })
    .where(
      and(
        eq(schema.orders.id, orderId),
        // Money already moved for UPI, so a CANCELLED (expired) order is still
        // recorded as paid; the card is activated if it's free again.
        payment.method === "UPI"
          ? inArray(schema.orders.status, ["PENDING", "CANCELLED"])
          : eq(schema.orders.status, "PENDING")
      )
    )
    .run();
  if (rowsAffected(res) !== 1) return false;

  const order = (await db
    .select()
    .from(schema.orders)
    .where(eq(schema.orders.id, orderId))
    .get())!;

  // Numbers are only taken once the payment is final, so there are no gaps.
  const fy = financialYear();
  const seq = await reserveSequence(db, `invoice:${fy}`, 1);
  await db
    .update(schema.orders)
    .set({ invoice_no: `HB/${fy}/${String(seq).padStart(4, "0")}` })
    .where(eq(schema.orders.id, orderId));

  if (order.user_id) {
    await extendPlan(db, order.user_id);
    await earnReferral(db, order);
  }
  // A renewal only extends the plan: the card is already the customer's.
  if (order.kind === "RENEWAL") {
    // Paid with credit: make sure the credit is spent (it may have been released if the order was replaced).
    if (order.credit_paise > 0 && order.user_id) {
      await db
        .insert(schema.referralLedger)
        .values({
          id: `rl_${crypto.randomUUID().replace(/-/g, "").slice(0, 20)}`,
          user_id: order.user_id,
          kind: "REDEEM",
          amount_paise: -order.credit_paise,
          order_id: order.id,
        })
        .onConflictDoNothing();
    }
    return true;
  }

  const card = await db
    .select({ token: schema.cards.public_token })
    .from(schema.cards)
    .where(eq(schema.cards.card_id, order.card_id))
    .get();
  if (card && order.user_id) {
    const claimed = await claimCard(db, card.token, order.user_id);
    if (!claimed.ok) {
      // Paid but the card was blocked or taken by someone else meanwhile:
      // keep the payment and flag it for a manual fix or refund.
      console.error("REFUND-CHECK: paid order could not activate card", orderId, claimed.reason);
    }
  }
  return true;
}

async function hashCode(orderId: string, code: string) {
  const data = new TextEncoder().encode(`${orderId}:${code}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function sixDigits() {
  // Rejection sampling keeps every code equally likely.
  const buf = new Uint32Array(1);
  let n: number;
  do {
    crypto.getRandomValues(buf);
    n = buf[0];
  } while (n >= 4_294_000_000);
  return String(n % 1_000_000).padStart(6, "0");
}

export type CashCodeResult =
  | { ok: true; code: string; expiresAt: string }
  | { ok: false; reason: "not_found" | "forbidden" | "not_pending" | "not_cash" };

/**
 * Manager confirms they received the cash: issues a fresh one-time code the
 * customer types in. Re-issuing replaces the previous code.
 */
export async function issueCashCode(
  db: DB,
  orderId: string,
  actor: { user_id: string; role: string }
): Promise<CashCodeResult> {
  const order = await db.select().from(schema.orders).where(eq(schema.orders.id, orderId)).get();
  if (!order) return { ok: false, reason: "not_found" };
  if (actor.role !== "admin" && actor.role !== "superadmin" && order.manager_id !== actor.user_id) {
    return { ok: false, reason: "forbidden" };
  }
  if (order.status !== "PENDING") return { ok: false, reason: "not_pending" };
  if (order.method !== "CASH") return { ok: false, reason: "not_cash" };

  const code = sixDigits();
  const expiresAt = new Date(Date.now() + CASH_CODE_TTL_MIN * 60_000).toISOString();
  await db
    .update(schema.orders)
    .set({
      cash_code_hash: await hashCode(orderId, code),
      cash_code_expires_at: expiresAt,
      cash_code_attempts: 0,
      cash_approved_by: actor.user_id,
      updated_at: new Date().toISOString(),
    })
    .where(and(eq(schema.orders.id, orderId), eq(schema.orders.status, "PENDING")));
  return { ok: true, code, expiresAt };
}

export type RedeemResult =
  | { ok: true }
  | { ok: false; reason: "not_found" | "no_code" | "expired" | "locked" | "wrong" | "already_paid" };

/** Customer types the manager's code: correct → order PAID, card ACTIVE. */
export async function redeemCashCode(
  db: DB,
  orderId: string,
  userId: string,
  code: string
): Promise<RedeemResult> {
  const order = await db
    .select()
    .from(schema.orders)
    .where(and(eq(schema.orders.id, orderId), eq(schema.orders.user_id, userId)))
    .get();
  if (!order) return { ok: false, reason: "not_found" };
  if (order.status === "PAID") return { ok: false, reason: "already_paid" };
  if (!order.cash_code_hash || !order.cash_code_expires_at) return { ok: false, reason: "no_code" };
  if (order.cash_code_attempts >= CASH_CODE_MAX_ATTEMPTS) return { ok: false, reason: "locked" };
  if (new Date(order.cash_code_expires_at).getTime() < Date.now()) {
    return { ok: false, reason: "expired" };
  }

  // Count the attempt first (atomically) so parallel guesses can't skip it.
  await db
    .update(schema.orders)
    .set({ cash_code_attempts: sql`${schema.orders.cash_code_attempts} + 1` })
    .where(eq(schema.orders.id, orderId));

  const given = await hashCode(orderId, code.replace(/\D/g, ""));
  if (given !== order.cash_code_hash) return { ok: false, reason: "wrong" };

  const paid = await markOrderPaid(db, orderId, {
    method: "CASH",
    approvedBy: order.cash_approved_by,
  });
  return paid ? { ok: true } : { ok: false, reason: "already_paid" };
}

/**
 * Orders for the payments page. `managerId`: a manager's id, "none" for
 * orders without a manager, or null for every order (admins).
 */
export async function fetchOrdersForManager(
  db: DB,
  managerId: string | null,
  range?: { from: string; to: string }
) {
  const mgr = alias(schema.profiles, "mgr");
  const prev = alias(schema.profiles, "prev");
  const q = db
    .select({
      order: schema.orders,
      username: schema.profiles.username,
      full_name: schema.profiles.full_name,
      manager_name: mgr.full_name,
      manager_username: mgr.username,
      moved_from_name: prev.full_name,
      moved_from_username: prev.username,
    })
    .from(schema.orders)
    .leftJoin(schema.profiles, eq(schema.profiles.user_id, schema.orders.user_id))
    .leftJoin(mgr, eq(mgr.user_id, schema.orders.manager_id))
    .leftJoin(prev, eq(prev.user_id, schema.orders.moved_from_manager_id))
    .orderBy(desc(schema.orders.created_at))
    .limit(500);
  const who =
    managerId === "none"
      ? isNull(schema.orders.manager_id)
      : managerId
        ? eq(schema.orders.manager_id, managerId)
        : undefined;
  // A range limits PAID orders by paid_at; anything still pending always shows.
  const when = range
    ? or(
        eq(schema.orders.status, "PENDING"),
        and(gte(schema.orders.paid_at, range.from), lt(schema.orders.paid_at, range.to))
      )
    : undefined;
  return who || when ? q.where(and(who, when)) : q;
}

/**
 * Admin override: activate a RESERVED card right away (cash received by the
 * admin, or settled offline). Uses the customer's open order — creating one
 * from their profile if they never reached the payment form — then marks it
 * PAID (invoice + ACTIVE card) with the admin as approver.
 */
export async function adminActivateCard(db: DB, cardId: string, adminId: string) {
  const card = await db
    .select()
    .from(schema.cards)
    .where(and(eq(schema.cards.card_id, cardId), isNull(schema.cards.deleted_at)))
    .get();
  if (!card || card.status !== "RESERVED" || !card.user_id) {
    return { ok: false as const, error: "Only a card that is awaiting payment can be activated." };
  }
  const { getSettings } = await import("@/lib/settings");
  const s = await getSettings(db);
  if (!s.card_price_inr) {
    const { claimCard } = await import("@/lib/cards");
    const r = await claimCard(db, card.public_token, card.user_id);
    return r.ok ? { ok: true as const, orderId: null } : { ok: false as const, error: "Could not activate" };
  }
  const order = await ensureCashOrder(db, { ...card, user_id: card.user_id }, s);
  const paid = await markOrderPaid(db, order.id, { method: "CASH", approvedBy: adminId });
  return paid ? { ok: true as const, orderId: order.id } : { ok: false as const, error: "Already paid" };
}

type CardRow = typeof schema.cards.$inferSelect;

/** The card's open order (created from the customer's profile if needed), set to CASH. */
async function ensureCashOrder(
  db: DB,
  card: CardRow & { user_id: string },
  s: { card_price_inr: number; gst_rate_percent: number }
) {
  const order = await openOrder(db, {
    userId: card.user_id,
    cardId: card.card_id,
    managerId: card.manager_id,
    amountPaise: Math.round(s.card_price_inr * 100),
    gstRateBp: Math.round(s.gst_rate_percent * 100),
  });
  const p = order.customer_name
    ? null
    : await db.select().from(schema.profiles).where(eq(schema.profiles.user_id, card.user_id)).get();
  await db
    .update(schema.orders)
    .set({
      method: "CASH",
      updated_at: new Date().toISOString(),
      ...(p
        ? { customer_name: p.full_name || p.username, customer_email: p.email || "", customer_phone: p.phone || "" }
        : {}),
    })
    .where(eq(schema.orders.id, order.id));
  return order;
}

/**
 * Manager (own cards) or admin (any card): "Activate" on an awaiting-payment
 * card → one-time cash code the customer types on their payment page.
 */
export async function issueCardCashCode(
  db: DB,
  cardId: string,
  actor: { user_id: string; role: string }
): Promise<CashCodeResult | { ok: false; reason: "not_reserved" | "payments_off" }> {
  const card = await db
    .select()
    .from(schema.cards)
    .where(and(eq(schema.cards.card_id, cardId), isNull(schema.cards.deleted_at)))
    .get();
  if (!card) return { ok: false, reason: "not_found" };
  const admin = actor.role === "admin" || actor.role === "superadmin";
  if (!admin && card.manager_id !== actor.user_id) return { ok: false, reason: "forbidden" };
  if (card.status !== "RESERVED" || !card.user_id) return { ok: false, reason: "not_reserved" };
  const { getSettings } = await import("@/lib/settings");
  const s = await getSettings(db);
  if (!s.card_price_inr) return { ok: false, reason: "payments_off" };
  const order = await ensureCashOrder(db, { ...card, user_id: card.user_id }, s);
  return issueCashCode(db, order.id, actor);
}

// ---------------------------------------------------------------------------
// Manager activation codes: for a card that isn't active yet the manager can
// issue a new activation code instead of the printed one. It works exactly
// like the printed code (register → enter code → pay → ACTIVE); generating
// again replaces it, so a code made for the wrong card wastes nothing.
// ---------------------------------------------------------------------------

/** Generations a manager gets per card before an admin must approve more. */
export const FREE_CODE_GENERATIONS = 2;

export type GenerateCodeResult =
  | { ok: true; code: string; expiresAt: string; remaining: number | null }
  | { ok: false; reason: "not_found" | "forbidden" | "not_available" }
  | { ok: false; reason: "needs_approval"; requestStatus: "PENDING" | "REJECTED" | "NEW" };

/**
 * New activation code for a card that isn't sold yet. It replaces the old one
 * and works for `code_ttl_seconds` (default 30 s). Managers get 2 per card;
 * after that each extra one needs an admin's approval (a request is filed
 * automatically). Admins are never limited.
 */
export async function generateManagerCode(
  db: DB,
  cardId: string,
  actor: { user_id: string; role: string }
): Promise<GenerateCodeResult> {
  const card = await db
    .select()
    .from(schema.cards)
    .where(and(eq(schema.cards.card_id, cardId), isNull(schema.cards.deleted_at)))
    .get();
  if (!card) return { ok: false, reason: "not_found" };
  const admin = actor.role === "admin" || actor.role === "superadmin";
  if (!admin && card.manager_id !== actor.user_id) return { ok: false, reason: "forbidden" };
  if (card.status !== "UNCLAIMED") return { ok: false, reason: "not_available" };

  const allowed = FREE_CODE_GENERATIONS + card.code_extra_allowed;
  if (!admin && card.code_generations >= allowed) {
    const open = await db
      .select({ status: schema.codeRequests.status })
      .from(schema.codeRequests)
      .where(and(eq(schema.codeRequests.card_id, card.card_id), eq(schema.codeRequests.status, "PENDING")))
      .get();
    if (open) return { ok: false, reason: "needs_approval", requestStatus: "PENDING" };
    await db.insert(schema.codeRequests).values({
      id: `req_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`,
      card_id: card.card_id,
      manager_id: actor.user_id,
    });
    const { notifyAdminsOfCodeRequest } = await import("@/lib/code-requests");
    await notifyAdminsOfCodeRequest(db, card.card_id, actor.user_id).catch(() => undefined);
    return { ok: false, reason: "needs_approval", requestStatus: "NEW" };
  }

  const { generateActivationCode } = await import("@/lib/cards");
  const { getSettings } = await import("@/lib/settings");
  const { code_ttl_seconds } = await getSettings(db);
  const code = generateActivationCode();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + code_ttl_seconds * 1000).toISOString();
  await db
    .update(schema.cards)
    .set({
      activation_code: code,
      manager_code_by: actor.user_id,
      manager_code_at: now.toISOString(),
      code_expires_at: expiresAt,
      code_generations: admin ? card.code_generations : card.code_generations + 1,
      updated_at: now.toISOString(),
    })
    .where(eq(schema.cards.card_id, card.card_id));
  return { ok: true, code, expiresAt, remaining: admin ? null : allowed - card.code_generations - 1 };
}


/** Start of the current month in India (IST), as an ISO string for paid_at comparisons. */
export function istMonthStart() {
  const ist = new Date(Date.now() + 5.5 * 3600_000);
  const start = Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), 1) - 5.5 * 3600_000;
  return new Date(start).toISOString();
}
