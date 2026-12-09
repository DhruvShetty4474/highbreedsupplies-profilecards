"use client";

/** Render a QR SVG (logo + card number included) to PNG bytes in the browser. */
export async function svgToPng(svg: string, size = 1024): Promise<Uint8Array> {
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  try {
    const img = new Image();
    img.decoding = "async";
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("Could not render QR"));
      img.src = url;
    });
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, size, size);
    // Smoothing on: round dots stay round when scaled (what the decode test used).
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, size, size);
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG failed"))), "image/png")
    );
    return new Uint8Array(await blob.arrayBuffer());
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function saveBytes(bytes: Uint8Array, filename: string, type: string) {
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** Fetch QR designs for a batch / series, render each to PNG, and save one ZIP. */
export async function downloadQrZip(query: string, onProgress?: (done: number, total: number) => void) {
  const res = await fetch(`/api/admin/cards/qr-zip?${query}`);
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(j.error || "Could not load QR codes");
  const { zipSync } = await import("fflate");
  const files: Record<string, Uint8Array> = {};
  const list = j.cards as { card_id: string; svg: string }[];
  for (let i = 0; i < list.length; i++) {
    files[`${list[i].card_id}.png`] = await svgToPng(list[i].svg);
    onProgress?.(i + 1, list.length);
  }
  // PNGs are already compressed: store them as-is.
  saveBytes(zipSync(files, { level: 0 }), `${j.name}.zip`, "application/zip");
}
