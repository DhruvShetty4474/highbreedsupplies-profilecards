import QRCode from "qrcode";

/**
 * Branded HighCard QR (SVG): rounded dot modules in brand green, rounded
 * "eyes" with a gold centre, a clean rounded space in the middle for the
 * logo, and the card number underneath. Error correction H (~30%) keeps it
 * scannable with a logo covering the centre.
 */
export function brandedQrSvg(text: string, cardId: string) {
  const qr = QRCode.create(text, { errorCorrectionLevel: "H" });
  const n = qr.modules.size;
  const data = qr.modules.data;
  const cell = 10;
  const quiet = 4 * cell; // quiet zone
  const size = n * cell + quiet * 2;
  const labelH = 64;
  const W = size;
  const H = size + labelH;

  const ink = "#062E24";
  const gold = "#C9971A";

  // Centre hole for the logo (about 22% of the code), kept on whole modules.
  const holeMods = Math.round(n * 0.22) | 1;
  const holeStart = Math.floor((n - holeMods) / 2);
  const inHole = (r: number, c: number) =>
    r >= holeStart - 1 && r < holeStart + holeMods + 1 && c >= holeStart - 1 && c < holeStart + holeMods + 1;
  const inEye = (r: number, c: number) =>
    (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);

  let dots = "";
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!data[r * n + c] || inEye(r, c) || inHole(r, c)) continue;
      const x = quiet + c * cell + cell / 2;
      const y = quiet + r * cell + cell / 2;
      dots += `<circle cx="${x}" cy="${y}" r="${cell * 0.42}"/>`;
    }
  }

  const eye = (r: number, c: number) => {
    const x = quiet + c * cell;
    const y = quiet + r * cell;
    return (
      `<rect x="${x + cell / 2}" y="${y + cell / 2}" width="${cell * 6}" height="${cell * 6}" rx="${cell * 1.8}" fill="none" stroke="${ink}" stroke-width="${cell}"/>` +
      `<rect x="${x + cell * 2}" y="${y + cell * 2}" width="${cell * 3}" height="${cell * 3}" rx="${cell * 0.9}" fill="${gold}"/>`
    );
  };

  const hx = quiet + holeStart * cell;
  const hs = holeMods * cell;
  const hole = `<rect x="${hx}" y="${hx}" width="${hs}" height="${hs}" rx="${cell * 2}" fill="#ffffff" stroke="#E2EAE5" stroke-width="2" stroke-dasharray="6 6"/>`;

  const label =
    `<rect x="${W / 2 - 120}" y="${size - 6}" width="240" height="46" rx="23" fill="${ink}"/>` +
    `<text x="${W / 2}" y="${size + 24}" text-anchor="middle" font-family="ui-monospace,SFMono-Regular,Menlo,Consolas,monospace" font-size="24" font-weight="700" letter-spacing="3" fill="#ffffff">${cardId}</text>`;

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">` +
    `<rect width="${W}" height="${H}" rx="36" fill="#ffffff"/>` +
    `<g fill="${ink}">${dots}</g>` +
    eye(0, 0) +
    eye(0, n - 7) +
    eye(n - 7, 0) +
    hole +
    label +
    `</svg>`
  );
}
