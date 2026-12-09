import { describe, expect, it } from "vitest";
import { fetchOrdersForManager } from "@/lib/orders";
import { freshDb, schema } from "./helpers/db";

describe("fetchOrdersForManager with a date range", () => {
  it("keeps PAID orders inside the range and every PENDING order", async () => {
    const db = await freshDb();
    const card = (id: string) => ({ card_id: id, public_token: `t-${id}`, nfc_url: "u", qr_url: "u" });
    await db.insert(schema.cards).values([card("C1"), card("C2"), card("C3")]);
    const base = { amount_paise: 100, gst_rate_bp: 1800 };
    await db.insert(schema.orders).values([
      { ...base, id: "in", card_id: "C1", status: "PAID", paid_at: "2026-12-05T10:00:00.000Z", invoice_no: "I1" },
      { ...base, id: "out", card_id: "C2", status: "PAID", paid_at: "2026-10-05T10:00:00.000Z", invoice_no: "I2" },
      { ...base, id: "wait", card_id: "C3", status: "PENDING", method: "CASH" },
    ]);
    const rows = await fetchOrdersForManager(db, null, {
      from: "2026-11-30T18:30:00.000Z",
      to: "2026-12-31T18:30:00.000Z",
    });
    expect(rows.map((r) => r.order.id).sort()).toEqual(["in", "wait"]);
    expect((await fetchOrdersForManager(db, null)).length).toBe(3);
    expect((await fetchOrdersForManager(db, "none", { from: "2026-12-01T00:00:00Z", to: "2026-12-02T00:00:00Z" })).map((r) => r.order.id)).toEqual(["wait"]);
  });
});
