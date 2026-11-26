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
  it("code activates only its card, once; regenerating replaces it; sale credited to manager", async () => {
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
    const ok = await enter(a.public_token, code);
    expect(ok.status).toBe(200);
    expect((await ok.json()).activated).toBe(true);
    expect((await db.select().from(schema.cards).where(eq(schema.cards.card_id, a.card_id)).get())?.status).toBe("ACTIVE");
    const order = await db.select().from(schema.orders).where(eq(schema.orders.card_id, a.card_id)).get();
    expect(order?.status).toBe("PAID");
    expect(order?.manager_id).toBe(mgrId);
    expect(order?.cash_approved_by).toBe(mgrId);
  });
});
