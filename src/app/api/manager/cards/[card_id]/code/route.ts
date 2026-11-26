import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { errorResponse } from "@/lib/api";
import { requireManager } from "@/lib/auth";
import { issueCardCashCode } from "@/lib/orders";

const ERRORS: Record<string, [number, string]> = {
  not_found: [404, "Card not found"],
  forbidden: [403, "This card isn't assigned to you"],
  not_reserved: [409, "Only a card that a customer has registered (awaiting payment) can be activated"],
  payments_off: [409, "Payments are switched off (card price is ₹0 in Settings)"],
  not_pending: [409, "This order is already paid or cancelled"],
  not_cash: [409, "The customer chose UPI for this order"],
};

/** Manager / admin: "Activate" → one-time code for the customer's payment page. */
export async function POST(_request: Request, { params }: { params: Promise<{ card_id: string }> }) {
  try {
    const me = await requireManager();
    const { card_id } = await params;
    const r = await issueCardCashCode(getDb(), card_id, me);
    if (!r.ok) {
      const [status, error] = ERRORS[r.reason] ?? [400, "Could not generate a code"];
      return NextResponse.json({ error }, { status });
    }
    return NextResponse.json({ ok: true, code: r.code, expires_at: r.expiresAt });
  } catch (err) {
    return errorResponse(err);
  }
}
