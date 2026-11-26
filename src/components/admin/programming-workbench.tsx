"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Card } from "@/lib/types";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

const STATUS: Record<Card["status"], { label: string; cls: string }> = {
  UNCLAIMED: { label: "Not active", cls: "bg-slate-200 text-slate-700" },
  RESERVED: { label: "Awaiting payment", cls: "bg-orange-100 text-orange-800" },
  ACTIVE: { label: "Active", cls: "bg-emerald-100 text-emerald-800" },
  BLOCKED: { label: "Deactivated", cls: "bg-red-100 text-red-700" },
};
const WRITE: Record<Card["programming_status"], { label: string; dot: string }> = {
  UNPROGRAMMED: { label: "Chip not written yet", dot: "bg-slate-300" },
  PROGRAMMED: { label: "Chip written & verified", dot: "bg-emerald-500" },
  FAILED: { label: "Chip verify failed: rewrite it", dot: "bg-red-500" },
};

export function ProgrammingWorkbench({
  cards,
  canVerify,
}: {
  cards: Card[];
  canVerify: boolean;
}) {
  const router = useRouter();
  const [cardId, setCardId] = useState(cards[0]?.card_id ?? "");
  const [payload, setPayload] = useState<Record<string, unknown> | null>(null);
  const [readback, setReadback] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [copied, setCopied] = useState(false);

  async function copyUrl() {
    if (!selected) return;
    await navigator.clipboard
      .writeText(selected.nfc_url)
      .catch(() => undefined);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  }

  const selected = useMemo(
    () => cards.find((c) => c.card_id === cardId),
    [cards, cardId],
  );

  async function loadProgrammingData() {
    setPending(true);
    setMessage(null);
    const res = await fetch(`/api/admin/cards/${cardId}/programming-data`);
    setPending(false);
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setMessage(body.error || "Failed to load programming data");
      return;
    }
    const body = await res.json();
    setPayload(body);
    setReadback(String(body.nfc_url || ""));
  }

  async function verify() {
    setPending(true);
    setMessage(null);
    const res = await fetch(`/api/admin/cards/${cardId}/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nfc_payload_readback: readback,
        device_meta: { tool: "highbreed-admin-ui", ts: Date.now() },
      }),
    });
    setPending(false);
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      setMessage(body.error || "Verification failed");
      return;
    }
    setMessage(
      body.success
        ? "Read-back verified — programming_status = PROGRAMMED. Activation status unchanged."
        : "Read-back mismatch — programming_status = FAILED. Rewrite the tag and verify again.",
    );
    router.refresh();
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
      <aside className="rounded-[28px] border border-white/70 bg-white/90 p-4 shadow-soft">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-hb-leaf">
          Select card
        </p>
        <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-hb-leaf">
          <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-emerald-500" />Chip verified</span>
          <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-slate-300" />Not written</span>
          <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-red-500" />Failed</span>
        </p>
        <div className="mt-3 max-h-[420px] space-y-1 overflow-y-auto">
          {cards.map((card) => (
            <button
              key={card.card_id}
              type="button"
              onClick={() => setCardId(card.card_id)}
              className={`flex w-full items-center justify-between gap-2 rounded-2xl border px-3 py-2 text-left text-sm transition ${
                card.card_id === cardId
                  ? "border-hb-action bg-hb-action/10 text-hb-ink ring-1 ring-hb-action"
                  : "border-transparent bg-hb-mist/60 text-hb-forest hover:bg-hb-mist"
              }`}
            >
              <span className="flex min-w-0 items-center gap-2">
                <span
                  title={WRITE[card.programming_status].label}
                  className={`h-2.5 w-2.5 shrink-0 rounded-full ${WRITE[card.programming_status].dot}`}
                />
                <span className="font-mono font-semibold">{card.card_id}</span>
              </span>
              <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${STATUS[card.status].cls}`}>
                {STATUS[card.status].label}
              </span>
            </button>
          ))}
        </div>
      </aside>

      <section className="space-y-4 rounded-[28px] border border-white/70 bg-white/90 p-5 shadow-soft">
        <div>
          <p className="text-sm text-hb-leaf">Selected</p>
          <p className="font-display text-3xl text-hb-ink">
            {selected?.card_id ?? "—"}
          </p>
        </div>

        {selected ? (
          <div className="grid gap-3 rounded-2xl bg-hb-mist/70 p-4 text-sm sm:grid-cols-[1fr_auto]">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-hb-leaf">
                Link to write on the chip
              </p>
              <p className="mt-1 break-all font-mono text-hb-ink">
                {selected.nfc_url}
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={copyUrl}
              className="self-start"
            >
              {copied ? "Copied ✓" : "Copy link"}
            </Button>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-hb-leaf">
                Activation code (print inside the packaging)
              </p>
              <p className="mt-1 font-mono text-lg tracking-[0.2em] text-hb-ink">
                {selected.activation_code ?? "—"}
              </p>
            </div>
          </div>
        ) : null}

        {canVerify ? (
          <>
            <Button onClick={loadProgrammingData} disabled={!cardId || pending}>
              Show full programming data (JSON)
            </Button>

            {payload ? (
              <pre className="overflow-x-auto rounded-2xl bg-hb-ink p-4 text-xs text-hb-mint">
                {JSON.stringify(payload, null, 2)}
              </pre>
            ) : null}

            <Input
              label="NFC read-back payload"
              value={readback}
              onChange={(e) => setReadback(e.target.value)}
              hint="Tap the card with your writer app's Read, then paste the URL it shows"
            />

            <Button
              variant="secondary"
              onClick={verify}
              disabled={!cardId || !readback || pending}
            >
              Verify read-back & sync state
            </Button>

            {message ? (
              <p className="text-sm text-hb-action" role="status">
                {message}
              </p>
            ) : null}
          </>
        ) : null}
      </section>
    </div>
  );
}
