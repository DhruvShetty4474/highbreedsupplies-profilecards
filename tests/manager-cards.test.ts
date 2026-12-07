import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { POST as codeRoute } from "@/app/api/manager/cards/[card_id]/code/route";
import { POST as managersRoute } from "@/app/api/admin/managers/route";
import { POST as settingsRoute } from "@/app/api/admin/settings/route";
import type { DB } from "@/db";
import { createBatch, reserveCard } from "@/lib/cards";
import { redeemCashCode } from "@/lib/orders";
import { freshDb, schema } from "./helpers/db";
import { params, req, signOutBrowser, testIp } from "./helpers/next";
import { login, registerUser, signedInAdmin, userIdFor } from "./helpers/users";

let db: DB;
let ip = 10;
beforeEach(async () => {
  db = await freshDb();
  signOutBrowser();
  testIp.value = `203.0.113.${150 + ip++}`;
});

describe("managers tab + manager card activation", () => {
  it("admin adds a manager; manager activates only their own card with a one-time code", async () => {
    await signedInAdmin();
    await login("boss@example.com");
    await settingsRoute(req("/api/admin/settings", { body: {
      card_price_inr: 999, gst_rate_percent: 18, free_trial_days: 7, seller_name: "HIGHBREED SUPPLIES",
      seller_gstin: "", seller_address: "", seller_phone: "", seller_email: "", hsn_code: "852352", terms_text: "Test terms for the card.",
    } }));
    const weak = await managersRoute(req("/api/admin/managers", { body: { full_name: "Mgr", email: "mgr@example.com", password: "weak" } }));
    expect(weak.status).toBe(400);
    const ok = await managersRoute(req("/api/admin/managers", { body: { full_name: "Mgr One", email: "mgr@example.com", password: "Manager@123" } }));
    expect(ok.status).toBe(200);
    const mgrId = await userIdFor(db, "mgr@example.com");
    expect((await db.select().from(schema.profiles).where(eq(schema.profiles.user_id, mgrId)).get())?.role).toBe("manager");

    const { cards } = await createBatch(db, { quantity: 2, label: "MGR", createdBy: null, baseUrl: "https://highfis.com", managerId: mgrId });
    const other = await createBatch(db, { quantity: 1, label: "OTH", createdBy: null, baseUrl: "https://highfis.com" });
    await registerUser({ email: "buyer@example.com", username: "buyer_x" });
    const buyer = await userIdFor(db, "buyer@example.com");
    await reserveCard(db, cards[0].public_token, buyer, cards[0].activation_code!);

    await login("mgr@example.com", "Manager@123");
    const call = (id: string) => codeRoute(req(`/api/manager/cards/${id}/code`, { body: {} }), params({ card_id: id }));
    expect((await call(other.cards[0].card_id)).status).toBe(403); // not theirs
    expect((await call(cards[1].card_id)).status).toBe(409); // not sold yet
    const r = await call(cards[0].card_id);
    expect(r.status).toBe(200);
    const { code } = await r.json();
    const order = await db.select().from(schema.orders).where(eq(schema.orders.card_id, cards[0].card_id)).get();
    expect((await redeemCashCode(db, order!.id, buyer, code)).ok).toBe(true);
    expect((await db.select().from(schema.cards).where(eq(schema.cards.card_id, cards[0].card_id)).get())?.status).toBe("ACTIVE");
  });
});

describe("manager activation code (card not active yet)", () => {
  it("works like the printed code, only for its card; regenerating replaces it", async () => {
    const { POST: genRoute } = await import("@/app/api/manager/cards/[card_id]/activation-code/route");
    const { POST: codeEntry } = await import("@/app/api/activate/[token]/code/route");
    await signedInAdmin();
    await login("boss@example.com");
    await settingsRoute(req("/api/admin/settings", { body: {
      card_price_inr: 500, gst_rate_percent: 18, free_trial_days: 7, points_per_card: 10, seller_name: "HIGHBREED SUPPLIES",
      seller_gstin: "", seller_address: "", seller_phone: "", seller_email: "", hsn_code: "852352", terms_text: "Test terms for the card.",
    } }));
    await managersRoute(req("/api/admin/managers", { body: { full_name: "Mgr Two", email: "mgr2@example.com", password: "Manager@123" } }));
    const mgrId = await userIdFor(db, "mgr2@example.com");
    const { cards } = await createBatch(db, { quantity: 2, label: "MC", createdBy: null, baseUrl: "https://highfis.com", managerId: mgrId });
    const [a, b] = cards;

    await login("mgr2@example.com", "Manager@123");
    const gen = async (id: string) => (await (await genRoute(req(`/api/manager/cards/${id}/activation-code`, { body: {} }), params({ card_id: id }))).json()).code as string;
    const oldCode = await gen(a.card_id);
    const code = await gen(a.card_id); // regenerated: old one dead
    expect(code).not.toBe(oldCode);

    await registerUser({ email: "walkin@example.com", username: "walk_in" });
    const enter = (token: string, c: string) => codeEntry(req(`/api/activate/${token}/code`, { body: { code: c } }), params({ token }));
    expect((await enter(b.public_token, code)).status).toBe(400); // wrong card: no effect
    expect((await db.select().from(schema.cards).where(eq(schema.cards.card_id, b.card_id)).get())?.status).toBe("UNCLAIMED");
    expect((await enter(a.public_token, oldCode)).status).toBe(400); // replaced code
    // Same as the printed code: card is reserved, then the normal payment flow.
    const ok = await enter(a.public_token, code);
    expect(ok.status).toBe(200);
    expect((await db.select().from(schema.cards).where(eq(schema.cards.card_id, a.card_id)).get())?.status).toBe("RESERVED");
    expect((await enter(a.public_token, a.activation_code!)).status).toBe(400); // printed code replaced
  });
});

describe("activation code limits, approval and expiry", () => {
  it("2 codes per card, 3rd needs admin approval; codes expire", async () => {
    const { POST: genRoute } = await import("@/app/api/manager/cards/[card_id]/activation-code/route");
    const { POST: decide } = await import("@/app/api/admin/requests/[id]/route");
    const { POST: codeEntry } = await import("@/app/api/activate/[token]/code/route");
    await signedInAdmin();
    await login("boss@example.com");
    await managersRoute(req("/api/admin/managers", { body: { full_name: "Mgr Three", email: "mgr3@example.com", password: "Manager@123" } }));
    const mgrId = await userIdFor(db, "mgr3@example.com");
    const { cards } = await createBatch(db, { quantity: 1, label: "LIM", createdBy: null, baseUrl: "https://highfis.com", managerId: mgrId });
    const card = cards[0];

    await login("mgr3@example.com", "Manager@123");
    const gen = () => genRoute(req(`/api/manager/cards/${card.card_id}/activation-code`, { body: {} }), params({ card_id: card.card_id }));
    const first = await (await gen()).json();
    expect(first.remaining).toBe(1);
    expect(Date.parse(first.expires_at) - Date.now()).toBeLessThanOrEqual(30_000);
    const second = await (await gen()).json();
    expect(second.remaining).toBe(0);
    const third = await gen();
    expect(third.status).toBe(403);
    expect((await third.json()).needs_approval).toBe(true);
    const requests = await db.select().from(schema.codeRequests);
    expect(requests).toHaveLength(1);
    expect((await gen()).status).toBe(403); // still pending, no duplicate request
    expect(await db.select().from(schema.codeRequests)).toHaveLength(1);

    // Manager can't approve their own request.
    expect((await decide(req(`/x`, { body: { approve: true } }), params({ id: requests[0].id }))).status).toBe(403);
    await login("boss@example.com");
    expect((await decide(req(`/x`, { body: { approve: true } }), params({ id: requests[0].id }))).status).toBe(200);

    await login("mgr3@example.com", "Manager@123");
    const fourth = await gen();
    expect(fourth.status).toBe(200);
    const { code } = await fourth.json();

    // Expired code is refused.
    await db.update(schema.cards).set({ code_expires_at: new Date(Date.now() - 1000).toISOString() }).where(eq(schema.cards.card_id, card.card_id));
    await registerUser({ email: "late@example.com", username: "late_one" });
    const late = await codeEntry(req(`/api/activate/${card.public_token}/code`, { body: { code } }), params({ token: card.public_token }));
    expect(late.status).toBe(410);
  });
});
