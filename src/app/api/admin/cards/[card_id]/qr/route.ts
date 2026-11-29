import QRCode from "qrcode";
import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { fetchCardById } from "@/lib/data";
import { brandedQrSvg } from "@/lib/qr-design";

type Params = { params: Promise<{ card_id: string }> };

/**
 * Admin QR for one card (?format=svg|png).
 * Pass ?view=1 to show inline (popup) instead of forcing a download.
 * SVG view mode leaves a clear centre for a logo and prints the card number below.
 */
export async function GET(request: Request, { params }: Params) {
  try {
    await requireAdmin();
    const { card_id } = await params;
    const card = await fetchCardById(card_id);
    if (!card) {
      return NextResponse.json({ error: "Card not found" }, { status: 404 });
    }

    const url = new URL(request.url);
    const format = url.searchParams.get("format") === "png" ? "png" : "svg";
    const view = url.searchParams.get("view") === "1";
    // High ECC so the centre can be covered by a logo and still scan.
    const opts = { errorCorrectionLevel: "H" as const, margin: 2 };
    const disposition = view && url.searchParams.get("download") !== "1" ? "inline" : "attachment";
    const headers = {
      "Content-Disposition": `${disposition}; filename="${card.card_id}-qr.${format}"`,
      "Cache-Control": "private, no-store",
    };

    if (format === "png") {
      const buf = await QRCode.toBuffer(card.qr_url, { ...opts, type: "png", width: 1024 });
      return new NextResponse(new Uint8Array(buf), {
        headers: { ...headers, "Content-Type": "image/png" },
      });
    }

    const svg = view
      ? brandedQrSvg(card.qr_url, card.card_id)
      : await QRCode.toString(card.qr_url, { ...opts, type: "svg", width: 512 });

    return new NextResponse(svg, {
      headers: { ...headers, "Content-Type": "image/svg+xml" },
    });
  } catch (err) {
    return errorResponse(err);
  }
}
