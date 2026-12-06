import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { POST as assignRoute } from "@/app/api/admin/cards/assign/route";
import { POST as cardManagerRoute } from "@/app/api/admin/cards/[card_id]/manager/route";
import { POST as batchManagerRoute } from "@/app/api/admin/batches/[batch_id]/manager/route";
import { GET as qrRoute } from "@/app/api/admin/cards/[card_id]/qr/route";
import { POST as managersRoute } from "@/app/api/admin/managers/route";
import type { DB } from "@/db";
import { createBatch } from "@/lib/cards";
import { freshDb, schema } from "./helpers/db";
import { params, req, signOutBrowser, testIp } from "./helpers/next";
import { signedInAdmin, userIdFor } from "./helpers/users";

let db: DB;
let ip = 10;
beforeEach(async () => {
  db = await freshDb();
  signOutBrowser();
  testIp.value = `198.51.100.${ip++}`;
});

async function twoManagers() {
  await signedInAdmin();
  await managersRoute(
    req("/api/admin/managers", {
      body: { full_name: "Mgr A", email: "mga@example.com", password: "Manager@123" },
    })
  );
  await managersRoute(
    req("/api/admin/managers", {
      body: { full_name: "Mgr B", email: "mgb@example.com", password: "Manager@123" },
    })
  );
  return {
    a: await userIdFor(db, "mga@example.com"),
    b: await userIdFor(db, "mgb@example.com"),
  };
}

describe("admin card manager assign", () => {
  it("creates unallocated cards and reassigns single / series / batch including ACTIVE", async () => {
    const { a, b } = await twoManagers();
    const batch = await createBatch(db, {
      quantity: 5,
      label: "RUN",
      createdBy: null,
      baseUrl: "https://highfis.com",
      managerId: null,
    });
    expect(batch.cards.every((c) => c.manager_id == null)).toBe(true);
    const [c0, c1, c2] = batch.cards;

    // Series of first three → manager A
    const series = await assignRoute(
      req("/api/admin/cards/assign", {
        body: { from_card_id: c0.card_id, to_card_id: c2.card_id, manager_id: a },
      })
    );
    expect(series.status).toBe(200);
    expect((await series.json()).updated).toBe(3);
    expect(
      (await db.select().from(schema.cards).where(eq(schema.cards.card_id, c1.card_id)).get())
        ?.manager_id
    ).toBe(a);

    // Single card → unallocated
    const one = await cardManagerRoute(
      req(`/api/admin/cards/${c1.card_id}/manager`, { body: { manager_id: null } }),
      params({ card_id: c1.card_id })
    );
    expect(one.status).toBe(200);
    expect(
      (await db.select().from(schema.cards).where(eq(schema.cards.card_id, c1.card_id)).get())
        ?.manager_id
    ).toBeNull();

    // Mark one card Active, then batch-reassign everything (including Active) to manager B
    await db
      .update(schema.cards)
      .set({
        status: "ACTIVE",
        activated_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .where(eq(schema.cards.card_id, c0.card_id));

    const batchRes = await batchManagerRoute(
      req(`/api/admin/batches/${batch.batchId}/manager`, { body: { manager_id: b } }),
      params({ batch_id: batch.batchId })
    );
    expect(batchRes.status).toBe(200);
    const rows = await db.select().from(schema.cards).where(eq(schema.cards.batch_id, batch.batchId));
    expect(rows).toHaveLength(5);
    expect(rows.every((r) => r.manager_id === b)).toBe(true);
    expect(rows.find((r) => r.card_id === c0.card_id)?.status).toBe("ACTIVE");
  });

  it("QR view mode is inline SVG with the logo and the card number", async () => {
    await signedInAdmin();
    const { cards } = await createBatch(db, {
      quantity: 1,
      label: "QR",
      createdBy: null,
      baseUrl: "https://highfis.com",
    });
    const res = await qrRoute(
      req(`/api/admin/cards/${cards[0].card_id}/qr?format=svg&view=1`),
      params({ card_id: cards[0].card_id })
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Disposition")).toMatch(/^inline/);
    const svg = await res.text();
    expect(svg).toContain("data:image/png;base64,"); // logo in the centre
    expect(svg).toContain(cards[0].card_id);
  });
});
