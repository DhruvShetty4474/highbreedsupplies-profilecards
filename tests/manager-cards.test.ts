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
