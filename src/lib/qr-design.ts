import QRCode from "qrcode";
import { QR_LOGO_DATA_URI } from "@/lib/qr-logo";

/**
 * HighCard QR (SVG), black on white: square modules, rounded finder eyes,
 * the HIGHBREED logo in the centre and the card number inside the
 * bottom-right corner. Error correction H (~30%) keeps it scannable with
 * both the logo and the number covering modules (verified with a decoder).
 */
export function brandedQrSvg(text: string, cardId: string) {
  const qr = QRCode.create(text, { errorCorrectionLevel: "H" });
  const n = qr.modules.size;
  const data = qr.modules.data;
  const cell = 10;
  const quiet = 4 * cell;
  const W = n * cell + quiet * 2;
  const ink = "#000000";

  // Centre logo area (~22% of the code), on whole modules.
  const logoMods = Math.round(n * 0.22) | 1;
  const logoStart = Math.floor((n - logoMods) / 2);
  const inLogo = (r: number, c: number) =>
    r >= logoStart - 1 && r <= logoStart + logoMods && c >= logoStart - 1 && c <= logoStart + logoMods;

  // Card-number tag inside the bottom-right corner (rows/cols counted from the edge).
  const tagRows = 3;
  const tagCols = Math.min(n - 9, 14);
  const inTag = (r: number, c: number) => r >= n - tagRows && c >= n - tagCols;

  const inEye = (r: number, c: number) =>
    (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);

  let path = "";
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!data[r * n + c] || inEye(r, c) || inLogo(r, c) || inTag(r, c)) continue;
      path += `M${quiet + c * cell},${quiet + r * cell}h${cell}v${cell}h-${cell}z`;
    }
  }

  const eye = (r: number, c: number) => {
    const x = quiet + c * cell;
    const y = quiet + r * cell;
    return (
      `<rect x="${x + cell / 2}" y="${y + cell / 2}" width="${cell * 6}" height="${cell * 6}" rx="${cell * 1.6}" fill="none" stroke="${ink}" stroke-width="${cell}"/>` +
      `<rect x="${x + cell * 2}" y="${y + cell * 2}" width="${cell * 3}" height="${cell * 3}" rx="${cell * 0.8}" fill="${ink}"/>`
    );
  };

  const lx = quiet + (logoStart - 1) * cell;
  const ls = (logoMods + 2) * cell;
  const pad = cell * 0.6;
  const logo =
    `<rect x="${lx}" y="${lx}" width="${ls}" height="${ls}" rx="${cell * 2}" fill="#ffffff"/>` +
    `<image href="${QR_LOGO_DATA_URI}" x="${lx + pad}" y="${lx + pad}" width="${ls - pad * 2}" height="${ls - pad * 2}" preserveAspectRatio="xMidYMid meet"/>`;

  const tx = quiet + (n - tagCols) * cell;
  const ty = quiet + (n - tagRows) * cell;
  const tw = tagCols * cell;
  const th = tagRows * cell;
  const tag =
    `<rect x="${tx}" y="${ty}" width="${tw}" height="${th}" rx="${cell}" fill="${ink}"/>` +
    `<text x="${tx + tw / 2}" y="${ty + th / 2}" dominant-baseline="central" text-anchor="middle" font-family="ui-monospace,SFMono-Regular,Menlo,Consolas,monospace" font-size="${cell * 1.75}" font-weight="700" letter-spacing="1" fill="#ffffff">${cardId}</text>`;

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${W}" width="${W}" height="${W}">` +
    `<rect width="${W}" height="${W}" fill="#ffffff"/>` +
    `<path d="${path}" fill="${ink}"/>` +
    eye(0, 0) +
    eye(0, n - 7) +
    eye(n - 7, 0) +
    logo +
    tag +
    `</svg>`
  );
}
