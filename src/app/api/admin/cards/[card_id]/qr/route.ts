import QRCode from "qrcode";
import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { fetchCardById } from "@/lib/data";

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

    let svg = await QRCode.toString(card.qr_url, { ...opts, type: "svg", width: 512 });
    if (view) {
      svg = withLogoHoleAndLabel(svg, card.card_id);
    }

    return new NextResponse(svg, {
      headers: { ...headers, "Content-Type": "image/svg+xml" },
    });
  } catch (err) {
    return errorResponse(err);
  }
}

/** Clear a centre circle for a logo and add the card number under the QR. */
function withLogoHoleAndLabel(svg: string, cardId: string) {
  const viewBoxMatch = svg.match(/viewBox="([^"]+)"/i);
  const widthMatch = svg.match(/\bwidth="([^"]+)"/i);
  const heightMatch = svg.match(/\bheight="([^"]+)"/i);
  const parts = (viewBoxMatch?.[1] ?? "0 0 512 512").split(/\s+/).map(Number);
  const vbW = parts[2] || 512;
  const vbH = parts[3] || 512;
  const w = Number(widthMatch?.[1]) || vbW;
  const h = Number(heightMatch?.[1]) || vbH;

  const labelH = Math.round(vbH * 0.18);
  const cx = vbW / 2;
  const cy = vbH / 2;
  const r = vbW * 0.14;

  const hole = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#ffffff"/>`;
  const label = `<text x="${cx}" y="${vbH + labelH * 0.72}" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace" font-size="${Math.round(labelH * 0.55)}" font-weight="700" fill="#1a3a2a">${cardId}</text>`;

  const out = svg
    .replace(/<svg\b([^>]*)>/i, (_m, attrs: string) => {
      let a = attrs
        .replace(/\bviewBox="[^"]*"/i, `viewBox="0 0 ${vbW} ${vbH + labelH}"`)
        .replace(/\bwidth="[^"]*"/i, `width="${w}"`)
        .replace(/\bheight="[^"]*"/i, `height="${Math.round(h * (1 + labelH / vbH))}"`);
      if (!/\bviewBox=/i.test(a)) a += ` viewBox="0 0 ${vbW} ${vbH + labelH}"`;
      return `<svg${a}>`;
    })
    .replace(/<\/svg>\s*$/i, `${hole}${label}</svg>`);

  return out;
}
