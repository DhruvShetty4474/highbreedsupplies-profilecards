"use client";

import { Sheet } from "@/components/ui/sheet";
import { useEffect, useState } from "react";

/** Opens the card QR in a popup (centre clear for logo, card number underneath). */
export function CardQrButton({ cardId, className = "text-hb-action", children = "QR" }: { cardId: string; className?: string; children?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [svg, setSvg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    setSvg(null);
    fetch(`/api/admin/cards/${cardId}/qr?format=svg&view=1`)
      .then(async (res) => {
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error || "Could not load QR");
        }
        return res.text();
      })
      .then((text) => {
        if (!cancelled) setSvg(text);
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message || "Could not load QR");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, cardId]);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className} aria-label={`Show QR for ${cardId}`}>
        {children}
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={`Card ${cardId}`}>
        <div className="flex flex-col items-center gap-3">
          {loading ? <p className="text-sm text-hb-leaf">Loading QR…</p> : null}
          {error ? (
            <p className="text-sm text-hb-danger" role="alert">
              {error}
            </p>
          ) : null}
          {svg ? (
            <div
              className="w-full max-w-[280px] [&_svg]:h-auto [&_svg]:w-full"
              dangerouslySetInnerHTML={{ __html: svg }}
            />
          ) : null}
          {svg ? (
            <button
              type="button"
              onClick={async () => {
                const { svgToPng, saveBytes } = await import("@/lib/qr-png");
                saveBytes(await svgToPng(svg), `${cardId}-qr.png`, "image/png");
              }}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-hb-deep px-4 text-sm font-semibold text-white"
            >
              Download PNG
            </button>
          ) : null}
        </div>
      </Sheet>
    </>
  );
}
