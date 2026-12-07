import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { errorResponse } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { reactivateUser, softDeleteUser } from "@/lib/delete-user";

const bodySchema = z.object({ action: z.enum(["deactivate", "reactivate"]) });

/** Admin: deactivate (sign-in blocked, profile hidden, data kept) or reactivate a customer/manager. */
export async function POST(request: Request, { params }: { params: Promise<{ userId: string }> }) {
  try {
    const me = await requireAdmin();
    const { userId } = await params;
    const parsed = bodySchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    const db = getDb();
    const target = await db
      .select({ role: schema.profiles.role, deleted_at: schema.profiles.deleted_at })
      .from(schema.profiles)
      .where(eq(schema.profiles.user_id, userId))
      .get();
    if (!target || target.role === "admin" || target.role === "superadmin" || userId === me.user_id) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    if (parsed.data.action === "deactivate") {
      if (!target.deleted_at) await softDeleteUser(db, userId);
    } else if (target.deleted_at) {
      await reactivateUser(db, userId);
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
