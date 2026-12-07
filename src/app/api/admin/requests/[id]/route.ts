import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { errorResponse } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { decideCodeRequest } from "@/lib/code-requests";

const bodySchema = z.object({ approve: z.boolean() });

/** Admin / super admin: approve or reject a manager's request for another activation code. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const me = await requireAdmin();
    const { id } = await params;
    const parsed = bodySchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    const ok = await decideCodeRequest(getDb(), id, parsed.data.approve, me.user_id);
    if (!ok) return NextResponse.json({ error: "Request not found or already decided" }, { status: 409 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
