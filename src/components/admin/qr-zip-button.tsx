"use client";

import { QrCode } from "lucide-react";
import { useState } from "react";
import { downloadQrZip } from "@/lib/qr-png";

/**
 * "QR codes" → ZIP of PNGs (one per card). `getQuery` returns the
 * batch / series query, or null (with a message) if inputs are missing.
 */
export function QrZipButton({
  getQuery,
  className,
}: {
  getQuery: () => string | { error: string };
  className?: string;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function go() {
    const q = getQuery();
    if (typeof q !== "string") {
      setError(q.error);
      return;
    }
    setError(null);
    setBusy("Preparing…");
    try {
      await downloadQrZip(q, (d, t) => setBusy(`${d}/${t}`));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <span className="inline-flex flex-col">
      <button
        type="button"
        onClick={go}
        disabled={Boolean(busy)}
        className={
          className ??
          "hb-focus inline-flex h-9 items-center gap-1.5 rounded-lg border border-hb-sand bg-white px-3 text-xs font-semibold text-hb-forest transition-colors hover:bg-hb-fog disabled:opacity-60"
        }
      >
        <QrCode className="h-4 w-4" />
        {busy ?? "QR codes"}
      </button>
      {error ? (
        <span className="mt-1 text-xs text-hb-danger" role="alert">
          {error}
        </span>
      ) : null}
    </span>
  );
}
