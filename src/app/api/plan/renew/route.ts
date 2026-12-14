import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getConfig } from "@/config";
import { getDb, schema } from "@/db";
import { errorResponse } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { hitRateLimit } from "@/lib/rate-limit";
import { createRazorpayOrder } from "@/lib/razorpay";
import { openRenewal } from "@/lib/renewal";
import { getSettings } from "@/lib/settings";

// The browser only says whether to use credit: price and credit are worked out on the server.
const bodySchema = z.object({
  use_credit: z.boolean(),
  terms: z.literal(true, { error: "Please accept the terms & conditions" }),
});

/** Start a yearly renewal (UPI via Razorpay). */
export async function POST(request: Request) {
  try {
    const profile = await requireUser();
    if (profile.role !== "client") {
      return NextResponse.json({ error: "Only customers renew a plan." }, { status: 403 });
    }
    const parsed = bodySchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid request" }, { status: 400 });
    }
    const config = getConfig();
    if (!config.features.razorpay) {
      return NextResponse.json({ error: "Online payments are not available yet. Please contact support." }, { status: 503 });
    }

    const db = getDb();
    const limit = await hitRateLimit(db, `renew:${profile.user_id}`, 10, 3600);
    if (!limit.ok) {
      return NextResponse.json(
        { error: "Too many attempts. Please try again later." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfter) } }
      );
    }

    const res = await openRenewal(db, profile.user_id, parsed.data.use_credit);
    if (!res.ok) return NextResponse.json({ error: res.error }, { status: res.status });
    const order = res.order;

    const rzp = await createRazorpayOrder({
      amountPaise: order.amount_paise,
      receipt: order.id,
      notes: { order_id: order.id, card_id: order.card_id, kind: "RENEWAL" },
    });
    await db.update(schema.orders).set({ razorpay_order_id: rzp.id }).where(eq(schema.orders.id, order.id));
    const settings = await getSettings(db);

    return NextResponse.json({
      ok: true,
      order_id: order.id,
      razorpay: {
        key: config.RAZORPAY_KEY_ID,
        order_id: rzp.id,
        amount: order.amount_paise,
        currency: "INR",
        name: settings.seller_name,
        description: "Professional plan renewal",
        prefill: { name: order.customer_name, email: order.customer_email, contact: order.customer_phone },
      },
    });
  } catch (err) {
    return errorResponse(err);
  }
}
