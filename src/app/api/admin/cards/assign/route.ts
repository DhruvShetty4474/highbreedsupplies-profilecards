import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { errorResponse } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { assignCardsManager, normaliseCardId } from "@/lib/cards";
import { assertManager } from "@/lib/managers";

const bodySchema = z.object({
  manager_id: z.string().min(1).nullable(),
  from_card_id: z.string().min(1).max(12),
  to_card_id: z.string().min(1).max(12),
});

/**
 * Re-assign a contiguous card-number series (e.g. HB000001–HB000010) to a
 * manager, or clear the manager to leave them unallocated.
 */
export async function POST(request: Request) {
  try {
    await requireAdmin();
    const parsed = bodySchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid assign payload" }, { status: 400 });
    }

    const from = normaliseCardId(parsed.data.from_card_id);
    const to = normaliseCardId(parsed.data.to_card_id);
    if (!from || !to) {
      return NextResponse.json(
        { error: "Enter card numbers like HB000001 or just 1" },
        { status: 400 }
      );
    }
    if (from > to) {
      return NextResponse.json(
        { error: "From card must be before (or equal to) the to card" },
        { status: 400 }
      );
    }

    const managerId = parsed.data.manager_id;
    const db = getDb();
    if (managerId && !(await assertManager(db, managerId))) {
      return NextResponse.json({ error: "That user is not a manager" }, { status: 400 });
    }

    const result = await assignCardsManager(db, managerId, {
      fromCardId: from,
      toCardId: to,
    });

    return NextResponse.json({
      ok: true,
      updated: result.updated,
      from,
      to,
      card_ids: result.cardIds,
    });
  } catch (err) {
    return errorResponse(err);
  }
}
