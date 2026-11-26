import { and, eq, isNull } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { AccountError, createAccountAsAdmin } from "@/lib/accounts";
import { errorResponse } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { uniqueUsername } from "@/lib/auth-server";

const createSchema = z.object({
  full_name: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email().max(254),
  phone: z.string().trim().max(40).optional(),
  password: z.string().max(128).optional(),
});

/**
 * Admin → Managers → Add manager. The only place managers are made:
 * an existing customer is promoted, otherwise a new manager account is
 * created (password needed, strong-password rule applies).
 */
export async function POST(request: Request) {
  try {
    await requireAdmin();
    const parsed = createSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json({ error: "Enter a name and a valid email" }, { status: 400 });
    }
    const { full_name, email, phone, password } = parsed.data;
    const db = getDb();
    const existing = await db
      .select({ id: schema.user.id, role: schema.profiles.role })
      .from(schema.user)
      .innerJoin(schema.profiles, eq(schema.profiles.user_id, schema.user.id))
      .where(and(eq(schema.user.email, email), isNull(schema.profiles.deleted_at)))
      .get();

    if (existing) {
      if (existing.role !== "client") {
        return NextResponse.json(
          { error: existing.role === "manager" ? "Already a manager" : "That account can't be a manager" },
          { status: 409 }
        );
      }
      await db
        .update(schema.profiles)
        .set({ role: "manager", updated_at: new Date().toISOString() })
        .where(eq(schema.profiles.user_id, existing.id));
      return NextResponse.json({ ok: true, promoted: true });
    }

    if (!password) {
      return NextResponse.json(
        { error: "No account with that email yet: set a password to create the manager account" },
        { status: 400 }
      );
    }
    try {
      const userId = await createAccountAsAdmin(
        { email, password, full_name, phone, username: await uniqueUsername(db, email.split("@")[0]) },
        { emailVerified: true }
      );
      await db.update(schema.profiles).set({ role: "manager", email }).where(eq(schema.profiles.user_id, userId));
    } catch (err) {
      if (err instanceof AccountError) {
        return NextResponse.json({ error: err.message }, { status: err.status });
      }
      throw err;
    }
    return NextResponse.json({ ok: true, created: true });
  } catch (err) {
    return errorResponse(err);
  }
}
