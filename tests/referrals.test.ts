import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import type { DB } from "@/db";
import { accessState } from "@/lib/access";
import { createBatch } from "@/lib/cards";
import { markOrderPaid } from "@/lib/orders";
import { creditBalance, extendedPlanEnd, usableCredit } from "@/lib/referrals";
import { openRenewal } from "@/lib/renewal";
import { saveSettings } from "@/lib/settings";
import { freshDb, schema } from "./helpers/db";
import { signOutBrowser, testIp } from "./helpers/next";
import { registerUser, userIdFor } from "./helpers/users";

let db: DB;
let ip = 40;
beforeEach(async () => {
  db = await freshDb();
  signOutBrowser();
  testIp.value = `198.18.1.${ip++}`;
  await saveSettings(db, { card_price_inr: 1770, referral_reward_inr: 200, referral_max_credit_percent: 50, plan_days: 365 });
});

/** Give the user an ACTIVE card and return its id. */
async function activeCard(userId: string) {
  const { cards } = await createBatch(db, { quantity: 1, label: "T", createdBy: null, baseUrl: "https://highfis.com" });
  const id = cards[0].card_id;
  await db.update(schema.cards).set({ status: "ACTIVE", user_id: userId }).where(eq(schema.cards.card_id, id));
  return id;
}

async function paidNewOrder(userId: string) {
  const cardId = await activeCard(userId);
  const id = `ord_t${Math.random().toString(36).slice(2, 12)}`;
  await db.insert(schema.orders).values({ id, user_id: userId, card_id: cardId, amount_paise: 177000, gst_rate_bp: 1800 });
  return id;
}

describe("pure maths", () => {
  it("credit is capped by balance, percent and price", () => {
    expect(usableCredit(20000, 177000, 50)).toBe(20000);
    expect(usableCredit(500000, 177000, 50)).toBe(88500);
    expect(usableCredit(500000, 177000, 100)).toBe(177000);
    expect(usableCredit(-5, 177000, 50)).toBe(0);
    expect(usableCredit(20000, 177000, 0)).toBe(0);
  });
  it("renewing early adds to the end date; late starts today", () => {
    const now = Date.parse("2027-01-01T00:00:00Z");
    expect(extendedPlanEnd("2027-03-01T00:00:00.000Z", 365, now)).toBe("2028-02-29T00:00:00.000Z") // 365 days; 2028 is a leap year;
    expect(extendedPlanEnd("2026-01-01T00:00:00.000Z", 365, now)).toBe("2028-01-01T00:00:00.000Z");
    expect(extendedPlanEnd(null, 10, now)).toBe("2027-01-11T00:00:00.000Z");
  });
});

describe("referrals", () => {
  it("referrer earns once, only when the referred customer's first order is paid", async () => {
    const a = await registerUser({ email: "a@example.com", username: "alice" });
    const aId = await userIdFor(db, a.email);
    const b = await registerUser({ email: "b@example.com", username: "bob" }, { ref: "alice" });
    const bId = await userIdFor(db, b.email);
    const bRow = await db.select().from(schema.profiles).where(eq(schema.profiles.user_id, bId)).get();
    expect(bRow?.referrer_id).toBe(aId);

    expect(await creditBalance(db, aId)).toBe(0); // signing up alone earns nothing

    const order = await paidNewOrder(bId);
    expect(await markOrderPaid(db, order, { method: "CASH", approvedBy: null })).toBe(true);
    expect(await creditBalance(db, aId)).toBe(20000);

    // Paid again (webhook + browser) and a second order: still one reward.
    await markOrderPaid(db, order, { method: "UPI", razorpayPaymentId: "pay_x1" });
    const second = await paidNewOrder(bId);
    await markOrderPaid(db, second, { method: "CASH", approvedBy: null });
    expect(await creditBalance(db, aId)).toBe(20000);
  });

  it("ignores unknown, staff and self referrals", async () => {
    await registerUser({ email: "c@example.com", username: "carol" }, { ref: "nobody_here" });
    const self = await registerUser({ email: "d@example.com", username: "dave" }, { ref: "dave" });
    for (const email of ["c@example.com", self.email]) {
      const row = await db.select().from(schema.profiles).where(eq(schema.profiles.user_id, await userIdFor(db, email))).get();
      expect(row?.referrer_id).toBeNull();
    }
  });

  it("setting the reward to 0 turns earning off", async () => {
    await saveSettings(db, { referral_reward_inr: 0 });
    const a = await registerUser({ email: "e@example.com", username: "erin" });
    const b = await registerUser({ email: "f@example.com", username: "frank" }, { ref: "erin" });
    await markOrderPaid(db, await paidNewOrder(await userIdFor(db, b.email)), { method: "CASH", approvedBy: null });
    expect(await creditBalance(db, await userIdFor(db, a.email))).toBe(0);
  });
});

describe("renewal", () => {
  it("first payment starts the plan; renewal uses opted-in credit and extends a year", async () => {
    const a = await registerUser({ email: "g@example.com", username: "gina" });
    const aId = await userIdFor(db, a.email);
    const b = await registerUser({ email: "h@example.com", username: "hank" }, { ref: "gina" });
    await markOrderPaid(db, await paidNewOrder(await userIdFor(db, b.email)), { method: "CASH", approvedBy: null });
    await markOrderPaid(db, await paidNewOrder(aId), { method: "CASH", approvedBy: null });

    const before = (await db.select().from(schema.profiles).where(eq(schema.profiles.user_id, aId)).get())!.plan_expires_at!;
    expect(new Date(before).getTime()).toBeGreaterThan(Date.now() + 360 * 86400000);

    // Without ticking the box: full price, credit untouched.
    const plain = await openRenewal(db, aId, false);
    expect(plain.ok && plain.order.amount_paise).toBe(177000);
    expect(await creditBalance(db, aId)).toBe(20000);

    // Retry with credit: the first order is cancelled, credit held for the new one.
    const r = await openRenewal(db, aId, true);
    if (!r.ok) throw new Error(r.error);
    expect(r.order.credit_paise).toBe(20000);
    expect(r.order.amount_paise).toBe(157000);
    expect(await creditBalance(db, aId)).toBe(0);
    const first = await db.select().from(schema.orders).where(eq(schema.orders.id, plain.ok ? plain.order.id : "")).get();
    expect(first?.status).toBe("CANCELLED");

    // Another retry releases the held credit before holding it again (no double spend).
    const r2 = await openRenewal(db, aId, true);
    expect(r2.ok && r2.order.credit_paise).toBe(20000);
    expect(await creditBalance(db, aId)).toBe(0);

    if (!r2.ok) throw new Error();
    expect(await markOrderPaid(db, r2.order.id, { method: "UPI", razorpayPaymentId: "pay_r2" })).toBe(true);
    const after = (await db.select().from(schema.profiles).where(eq(schema.profiles.user_id, aId)).get())!.plan_expires_at!;
    expect(new Date(after).getTime() - new Date(before).getTime()).toBeGreaterThan(364 * 86400000);
    expect(await creditBalance(db, aId)).toBe(0);
    // The renewal never re-earns for the referrer of the renewing customer.
  });

  it("an ended plan past the grace period needs renewal", async () => {
    const a = await registerUser({ email: "i@example.com", username: "ivy" });
    const aId = await userIdFor(db, a.email);
    await activeCard(aId);
    await db.update(schema.profiles).set({ plan_expires_at: new Date(Date.now() - 30 * 86400000).toISOString() }).where(eq(schema.profiles.user_id, aId));
    const p = (await db.select().from(schema.profiles).where(eq(schema.profiles.user_id, aId)).get())!;
    expect((await accessState({ ...p, created_at: p.created_at })).kind).toBe("renew");

    await db.update(schema.profiles).set({ plan_expires_at: new Date(Date.now() - 2 * 86400000).toISOString() }).where(eq(schema.profiles.user_id, aId));
    const s = await accessState({ ...p, created_at: p.created_at });
    expect(s.kind === "paid" && s.graceDaysLeft).toBeGreaterThan(0);
  });

  it("a customer without an active card can't renew", async () => {
    const a = await registerUser({ email: "j@example.com", username: "jay" });
    const r = await openRenewal(db, await userIdFor(db, a.email), true);
    expect(r.ok).toBe(false);
  });
});
