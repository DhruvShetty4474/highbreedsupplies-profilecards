import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { errorResponse } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { assignCardsManager } from "@/lib/cards";
import { assertManager } from "@/lib/managers";

const bodySchema = z.object({ manager_id: z.string().min(1).nullable() });

/**
 * Re-assign a batch to another manager (or unallocate). Every card in the
 * batch moves — Not active, Awaiting payment, Active, and Deactivated.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ batch_id: string }> }
) {
  try {
    await requireAdmin();
    const { batch_id } = await params;
    const parsed = bodySchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: "Invalid manager" }, { status: 400 });
    const managerId = parsed.data.manager_id;
    const db = getDb();
    if (managerId && !(await assertManager(db, managerId))) {
      return NextResponse.json({ error: "That user is not a manager" }, { status: 400 });
    }

    const batch = await db
      .select({ batch_id: schema.cardBatches.batch_id })
      .from(schema.cardBatches)
      .where(eq(schema.cardBatches.batch_id, batch_id))
      .get();
    if (!batch) return NextResponse.json({ error: "Batch not found" }, { status: 404 });

    const result = await assignCardsManager(db, managerId, { batchId: batch_id });
    await db
      .update(schema.cardBatches)
      .set({ manager_id: managerId })
      .where(eq(schema.cardBatches.batch_id, batch_id));

    return NextResponse.json({ ok: true, updated: result.updated });
  } catch (err) {
    return errorResponse(err);
  }
}
