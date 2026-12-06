import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { errorResponse } from "@/lib/api";
import { requireSuperAdmin } from "@/lib/auth";
import { assertManager } from "@/lib/managers";

const bodySchema = z.object({
  base_salary_inr: z.coerce.number().min(0).max(10_000_000),
  commission_per_card_inr: z.coerce.number().min(0).max(1_000_000),
  commission_pct: z.coerce.number().min(0).max(100),
});

/** Super admin: set a manager's monthly salary and commission. */
export async function POST(request: Request, { params }: { params: Promise<{ managerId: string }> }) {
  try {
    await requireSuperAdmin();
    const { managerId } = await params;
    const db = getDb();
    if (!(await assertManager(db, managerId))) {
      return NextResponse.json({ error: "That user is not a manager" }, { status: 400 });
    }
    const parsed = bodySchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: "Enter valid amounts" }, { status: 400 });
    const v = {
      base_salary_paise: Math.round(parsed.data.base_salary_inr * 100),
      commission_per_card_paise: Math.round(parsed.data.commission_per_card_inr * 100),
      commission_pct_bp: Math.round(parsed.data.commission_pct * 100),
      updated_at: new Date().toISOString(),
    };
    await db
      .insert(schema.managerPay)
      .values({ manager_id: managerId, ...v })
      .onConflictDoUpdate({ target: schema.managerPay.manager_id, set: v });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
