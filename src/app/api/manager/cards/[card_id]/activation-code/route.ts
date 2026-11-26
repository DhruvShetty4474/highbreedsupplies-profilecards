import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { errorResponse } from "@/lib/api";
import { requireManager } from "@/lib/auth";
import { generateManagerCode } from "@/lib/orders";

const ERRORS: Record<string, [number, string]> = {
  not_found: [404, "Card not found"],
  forbidden: [403, "This card isn't assigned to you"],
  not_available: [409, "This card is already registered, active or deactivated"],
};

/** Manager / admin: one-time activation code for a card that isn't active yet (replaces any older one). */
export async function POST(_request: Request, { params }: { params: Promise<{ card_id: string }> }) {
  try {
    const me = await requireManager();
    const { card_id } = await params;
    const r = await generateManagerCode(getDb(), card_id, me);
    if (!r.ok) {
      const [status, error] = ERRORS[r.reason];
      return NextResponse.json({ error }, { status });
    }
    return NextResponse.json({ ok: true, code: r.code });
  } catch (err) {
    return errorResponse(err);
  }
}
