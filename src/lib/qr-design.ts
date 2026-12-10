import QRCode from "qrcode";
import { QR_LOGO_DATA_URI } from "@/lib/qr-logo";

/**
 * HighCard QR (SVG), black only: round dot modules, rounded finder "eyes",
 * the HIGHBREED logo centred in a clear space, and the card number in a tag
 * inside the bottom-right corner. Error correction H (~30%) keeps it
 * scannable with both covered (verified with a decoder at print sizes).
 */
/** `cardId` is optional: without it (profile share QR) there is no corner tag. */
export function brandedQrSvg(text: string, cardId?: string) {
  const qr = QRCode.create(text, { errorCorrectionLevel: "H" });
  const n = qr.modules.size;
  const data = qr.modules.data;
  const cell = 10;
  const quiet = 4 * cell;
  const W = n * cell + quiet * 2;
  const ink = "#000000";

  // Centre logo space: an odd number of modules so it sits exactly in the middle.
  let logoMods = Math.round(n * 0.24);
  if (logoMods % 2 === 0) logoMods += 1;
  const logoStart = (n - logoMods) / 2; // integer because n and logoMods are both odd
  const inLogo = (r: number, c: number) =>
    r >= logoStart && r < logoStart + logoMods && c >= logoStart && c < logoStart + logoMods;

  // Card-number tag inside the bottom-right corner.
  const tagRows = 4;
  const tagCols = Math.min(n - 9, 16);
  const inTag = (r: number, c: number) => Boolean(cardId) && r >= n - tagRows && c >= n - tagCols;

  const inEye = (r: number, c: number) =>
    (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);

  let dots = "";
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!data[r * n + c] || inEye(r, c) || inLogo(r, c) || inTag(r, c)) continue;
      // Round dots (brand look). Decoded 8/8 with ZXing (the engine behind most phone
      // scanners) as PNGs from 200 to 2048 px; the stricter jsQR library misreads them.
      dots += `<circle cx="${quiet + c * cell + cell / 2}" cy="${quiet + r * cell + cell / 2}" r="${cell * 0.45}"/>`;
    }
  }

  const eye = (r: number, c: number) => {
    const x = quiet + c * cell;
    const y = quiet + r * cell;
    return (
      `<rect x="${x + cell / 2}" y="${y + cell / 2}" width="${cell * 6}" height="${cell * 6}" rx="${cell * 1.8}" fill="none" stroke="${ink}" stroke-width="${cell}"/>` +
      `<rect x="${x + cell * 2}" y="${y + cell * 2}" width="${cell * 3}" height="${cell * 3}" rx="${cell * 0.9}" fill="${ink}"/>`
    );
  };

  // Logo: white rounded square exactly over the cleared modules, logo centred inside.
  const lx = quiet + logoStart * cell;
  const ls = logoMods * cell;
  // The logo PNG has wide transparent margins: draw it larger than the box,
  // centred on it, and clip to the box so the mark fills the space.
  const scale = 1.45;
  const img = ls * scale;
  const io = lx - (img - ls) / 2;
  const logo =
    `<defs><clipPath id="hb-logo-clip"><rect x="${lx}" y="${lx}" width="${ls}" height="${ls}" rx="${cell * 1.8}"/></clipPath></defs>` +
    `<rect x="${lx}" y="${lx}" width="${ls}" height="${ls}" rx="${cell * 1.8}" fill="#ffffff"/>` +
    `<image href="${QR_LOGO_DATA_URI}" x="${io}" y="${io}" width="${img}" height="${img}" preserveAspectRatio="xMidYMid meet" clip-path="url(#hb-logo-clip)"/>`;

  // Card number: black tag inside the bottom-right corner, large readable text.
  const gap = cell * 0.5;
  const tx = quiet + (n - tagCols) * cell + gap;
  const ty = quiet + (n - tagRows) * cell + gap;
  const tw = tagCols * cell - gap;
  const th = tagRows * cell - gap;
  const tag = !cardId
    ? ""
    :
    `<rect x="${tx}" y="${ty}" width="${tw}" height="${th}" rx="${cell * 1.2}" fill="${ink}"/>` +
    `<text x="${tx + tw / 2}" y="${ty + th / 2}" dominant-baseline="central" text-anchor="middle" font-family="ui-monospace,SFMono-Regular,Menlo,Consolas,monospace" font-size="${Math.min(cell * 2.6, (tw / cardId!.length) * 1.55)}" font-weight="800" letter-spacing="0.5" fill="#ffffff">${cardId}</text>`;

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${W}" width="${W}" height="${W}">` +
    `<rect width="${W}" height="${W}" fill="#ffffff"/>` +
    `<g fill="${ink}">${dots}</g>` +
    eye(0, 0) +
    eye(0, n - 7) +
    eye(n - 7, 0) +
    logo +
    tag +
    `</svg>`
  );
}
