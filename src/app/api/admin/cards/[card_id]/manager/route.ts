import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { errorResponse } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { assignCardsManager } from "@/lib/cards";
import { assertManager } from "@/lib/managers";
import { fetchCardById } from "@/lib/data";

const bodySchema = z.object({ manager_id: z.string().min(1).nullable() });

type Params = { params: Promise<{ card_id: string }> };

/** Assign or clear the manager on a single card (any status). */
export async function POST(request: Request, { params }: Params) {
  try {
    await requireAdmin();
    const { card_id } = await params;
    const card = await fetchCardById(card_id);
    if (!card) return NextResponse.json({ error: "Card not found" }, { status: 404 });

    const parsed = bodySchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: "Invalid manager" }, { status: 400 });

    const managerId = parsed.data.manager_id;
    const db = getDb();
    if (managerId && !(await assertManager(db, managerId))) {
      return NextResponse.json({ error: "That user is not a manager" }, { status: 400 });
    }

    const result = await assignCardsManager(db, managerId, { cardIds: [card_id] });
    return NextResponse.json({ ok: true, updated: result.updated });
  } catch (err) {
    return errorResponse(err);
  }
}
