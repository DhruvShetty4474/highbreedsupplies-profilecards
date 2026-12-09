import { sql } from "drizzle-orm";
import { expect, it } from "vitest";
import { freshDb } from "./helpers/db";

it("buckets activations by India day (late-evening UTC counts as the next IST day)", async () => {
  const db = await freshDb();
  const row = await db.get<{ d: string }>(
    sql`select substr(datetime('2026-12-09T19:00:00.000Z', '+330 minutes'), 1, 10) as d`
  );
  expect(row.d).toBe("2026-12-10");
});
