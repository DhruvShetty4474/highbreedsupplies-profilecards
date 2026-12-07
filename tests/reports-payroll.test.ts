import { eq } from "drizzle-orm";
import { unzipSync, strFromU8 } from "fflate";
import { beforeEach, describe, expect, it } from "vitest";
import { GET as exportRoute } from "@/app/api/admin/reports/export/route";
import { GET as payrollExport } from "@/app/api/admin/payroll/export/route";
import { POST as payRoute } from "@/app/api/admin/payroll/[managerId]/route";
import type { DB } from "@/db";
import { createBatch } from "@/lib/cards";
import { markOrderPaid, openOrder } from "@/lib/orders";
import { buildPayroll, currentMonth } from "@/lib/payroll";
import { buildReports } from "@/lib/reports";
import { freshDb, schema } from "./helpers/db";
import { params, req, signOutBrowser, testIp } from "./helpers/next";
import { login, registerUser, signedInAdmin, userIdFor } from "./helpers/users";

let db: DB;
let ip = 1;
beforeEach(async () => {
  db = await freshDb();
  signOutBrowser();
  testIp.value = `198.18.9.${ip++}`;
});

async function paidSale() {
  await registerUser({ email: "mgr@example.com", username: "mgr_one" });
  const mgr = await userIdFor(db, "mgr@example.com");
  await db.update(schema.profiles).set({ role: "manager" }).where(eq(schema.profiles.user_id, mgr));
  await registerUser({ email: "buyer@example.com", username: "buyer_one" });
  const buyer = await userIdFor(db, "buyer@example.com");
  const { cards } = await createBatch(db, { quantity: 2, label: "R", createdBy: null, baseUrl: "https://highfis.com", managerId: mgr });
  await db.update(schema.cards).set({ status: "RESERVED", user_id: buyer }).where(eq(schema.cards.card_id, cards[0].card_id));
  const order = await openOrder(db, { userId: buyer, cardId: cards[0].card_id, managerId: mgr, amountPaise: 118000, gstRateBp: 1800 });
  await db.update(schema.orders).set({ customer_name: "Asha", customer_phone: "9876543210", method: "CASH" }).where(eq(schema.orders.id, order.id));
  await markOrderPaid(db, order.id, { method: "CASH", approvedBy: mgr });
  return { mgr };
}

describe("reports", () => {
  it("builds the six reports from paid orders", async () => {
    await paidSale();
    const today = new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10);
    const r = await buildReports(db, { from: today, to: today });
    expect(r.daily.rows[0]).toEqual([today, 1, 1000, 0, 1000, 180, 1180, 0, 1180]);
    expect(r.items.rows[0][4]).toBe(1);
    expect(r.zreport.rows[0][3]).toBe(1180); // cash sales
    expect(r.log.rows[0][5]).toContain("HighCard");
    expect(r.gst.rows[0].slice(4, 11)).toEqual([1000, "9%", 90, "9%", 90, 0, 1180]);
    expect(r.inventory.rows[0][4]).toBe(4); // stock in: 2 + one card per registered test user
  });

  it("exports a real xlsx (admins only)", async () => {
    await paidSale();
    signOutBrowser();
    expect((await exportRoute(req("/api/admin/reports/export"))).status).toBe(401);
    await signedInAdmin();
    await login("boss@example.com");
    const res = await exportRoute(req("/api/admin/reports/export"));
    expect(res.headers.get("content-type")).toContain("spreadsheetml");
    const files = unzipSync(new Uint8Array(await res.arrayBuffer()));
    expect(Object.keys(files)).toContain("xl/worksheets/sheet6.xml");
    expect(strFromU8(files["xl/workbook.xml"])).toContain("GST Summary");
  });
});

describe("payroll", () => {
  it("salary + commission per manager; admins and super admin, not managers", async () => {
    const { mgr } = await paidSale();
    const body = { base_salary_inr: 15000, commission_per_card_inr: 50, commission_pct: 5 };
    // a manager is refused; a regular admin is allowed
    await login("mgr@example.com");
    expect((await payRoute(req(`/api/admin/payroll/${mgr}`, { body }), params({ managerId: mgr }))).status).toBe(403);
    await registerUser({ email: "adm@example.com", username: "adm_x" });
    await db.update(schema.profiles).set({ role: "admin" }).where(eq(schema.profiles.email, "adm@example.com"));
    await login("adm@example.com");
    expect((await payRoute(req(`/api/admin/payroll/${mgr}`, { body }), params({ managerId: mgr }))).status).toBe(200);

    await signedInAdmin();
    await login("boss@example.com");
    expect((await payRoute(req(`/api/admin/payroll/${mgr}`, { body }), params({ managerId: mgr }))).status).toBe(200);
    const [row] = await buildPayroll(db, currentMonth());
    expect(row.cards_sold).toBe(1);
    expect(row.commission_paise).toBe(5000 + 5900); // ₹50 per card + 5% of ₹1180
    expect(row.total_paise).toBe(1_500_000 + 10900);
    const x = await payrollExport(req(`/api/admin/payroll/export?month=${currentMonth()}`));
    expect(x.status).toBe(200);
  });
});
