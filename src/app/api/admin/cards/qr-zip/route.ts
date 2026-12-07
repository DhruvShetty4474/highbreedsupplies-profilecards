import { and, eq, gte, isNull, lte } from "drizzle-orm";
import { strToU8, zipSync } from "fflate";
import { NextResponse } from "next/server";
import { getDb, schema } from "@/db";
import { errorResponse } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { normaliseCardId } from "@/lib/cards";
import { brandedQrSvg } from "@/lib/qr-design";

const MAX = 1000;

/**
 * ZIP of print-ready QR codes (one SVG per card, named by card number):
 * ?batch=<batch_id>  or  ?from=HB000001&to=HB000050
 */
export async function GET(request: Request) {
  try {
    await requireAdmin();
    const url = new URL(request.url);
    const batch = url.searchParams.get("batch");
    const from = normaliseCardId(url.searchParams.get("from") ?? "");
    const to = normaliseCardId(url.searchParams.get("to") ?? "");

    let where;
    let name: string;
    if (batch) {
      where = and(eq(schema.cards.batch_id, batch), isNull(schema.cards.deleted_at));
      name = `qr-${batch}`;
    } else if (from && to && from <= to) {
      where = and(gte(schema.cards.card_id, from), lte(schema.cards.card_id, to), isNull(schema.cards.deleted_at));
      name = `qr-${from}-${to}`;
    } else {
      return NextResponse.json({ error: "Give a batch, or a From and To card number (e.g. HB000001)" }, { status: 400 });
    }

    const cards = await getDb()
      .select({ card_id: schema.cards.card_id, qr_url: schema.cards.qr_url })
      .from(schema.cards)
      .where(where)
      .orderBy(schema.cards.card_id)
      .limit(MAX + 1);
    if (cards.length === 0) return NextResponse.json({ error: "No cards found" }, { status: 404 });
    if (cards.length > MAX) {
      return NextResponse.json({ error: `Too many cards: download at most ${MAX} at a time` }, { status: 400 });
    }

    const files: Record<string, Uint8Array> = {};
    for (const c of cards) files[`${c.card_id}.svg`] = strToU8(brandedQrSvg(c.qr_url, c.card_id));
    const zip = zipSync(files, { level: 6 });
    return new Response(new Uint8Array(zip), {
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="${name}.zip"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (err) {
    return errorResponse(err);
  }
}
