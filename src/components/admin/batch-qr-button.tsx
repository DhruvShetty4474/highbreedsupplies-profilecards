"use client";

import { QrZipButton } from "@/components/admin/qr-zip-button";

/** Batches list: all QR codes of one batch as PNGs in a ZIP. */
export function BatchQrButton({ batchId }: { batchId: string }) {
  return <QrZipButton getQuery={() => `batch=${encodeURIComponent(batchId)}`} />;
}
