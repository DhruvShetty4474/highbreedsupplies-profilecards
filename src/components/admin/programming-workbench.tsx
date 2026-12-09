"use client";

import { liveActivationCode } from "@/lib/card-code";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Card } from "@/lib/types";
import { Check, Copy, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

const STATUS: Record<Card["status"], { label: string; dot: string }> = {
  UNCLAIMED: { label: "Not active", dot: "bg-stone-300" },
  RESERVED: { label: "Awaiting payment", dot: "bg-amber-500" },
  ACTIVE: { label: "Active", dot: "bg-hb-leaf" },
  BLOCKED: { label: "Deactivated", dot: "bg-hb-danger" },
};
const label = "text-xs font-medium text-stone-500";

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
  const [q, setQ] = useState("");
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 5000);
    return () => window.clearInterval(t);
  }, []);
  const shown = useMemo(() => {
    const t = q.trim().toUpperCase();
    return t ? cards.filter((c) => c.card_id.includes(t)) : cards;
  }, [cards, q]);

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
    <div className="grid items-start gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
      <aside className="rounded-xl border border-hb-sand/80 bg-white p-3">
        <label className="relative block">
          <span className="sr-only">Find a card</span>
          <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Find a card, e.g. 000123"
            className="hb-focus h-10 w-full rounded-lg border border-hb-sand bg-white pl-9 pr-3 text-sm text-hb-ink placeholder:text-stone-400"
          />
        </label>
        <p className="mb-1 mt-3 px-1 text-xs tabular-nums text-stone-500">
          {shown.length} of {cards.length} cards
        </p>
        <div className="max-h-[420px] space-y-0.5 overflow-y-auto">
          {shown.map((card) => {
            const on = card.card_id === cardId;
            return (
              <button
                key={card.card_id}
                type="button"
                onClick={() => setCardId(card.card_id)}
                aria-pressed={on}
                className={`hb-focus flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                  on ? "bg-hb-fog text-hb-ink ring-1 ring-hb-sand" : "text-hb-forest hover:bg-hb-fog/70"
                }`}
              >
                <span className={`font-mono ${on ? "font-semibold" : "font-medium"}`}>{card.card_id}</span>
                <span className="inline-flex shrink-0 items-center gap-1.5 text-xs text-stone-500">
                  <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${STATUS[card.status].dot}`} />
                  {STATUS[card.status].label}
                </span>
              </button>
            );
          })}
          {shown.length === 0 ? <p className="px-3 py-6 text-center text-sm text-stone-500">No card matches</p> : null}
        </div>
      </aside>

      <section className="space-y-4 rounded-xl border border-hb-sand/80 bg-white p-5">
        <div>
          <p className={label}>Selected card</p>
          <p className="mt-0.5 font-mono text-2xl font-semibold text-hb-ink">{selected?.card_id ?? "None"}</p>
        </div>

        {selected ? (
          <div className="grid gap-4 rounded-lg border border-hb-sand/70 bg-hb-fog/60 p-4 text-sm sm:grid-cols-[minmax(0,1fr)_auto]">
            <div className="min-w-0">
              <p className={label}>Link to write on the chip</p>
              <p className="mt-1 break-all font-mono text-hb-ink">{selected.nfc_url}</p>
            </div>
            <button
              type="button"
              onClick={copyUrl}
              className="hb-focus inline-flex h-10 items-center justify-center gap-1.5 self-start rounded-lg border border-hb-sand bg-white px-3.5 text-sm font-semibold text-hb-forest transition-colors hover:bg-hb-fog"
            >
              {copied ? <Check className="h-4 w-4 text-hb-leaf" /> : <Copy className="h-4 w-4" />}
              {copied ? "Copied" : "Copy link"}
            </button>
            {liveActivationCode(selected, now) ? (
              <div>
                <p className={label}>Activation code</p>
                <p className="mt-1 font-mono text-lg tracking-[0.2em] text-hb-ink">{liveActivationCode(selected, now)}</p>
              </div>
            ) : null}
          </div>
        ) : null}

        {canVerify ? (
          <>
            <Button onClick={loadProgrammingData} disabled={!cardId || pending}>
              Show full programming data (JSON)
            </Button>

            {payload ? (
              <pre className="overflow-x-auto rounded-lg bg-hb-ink p-4 text-xs text-hb-mint">
                {JSON.stringify(payload, null, 2)}
              </pre>
            ) : null}

            <Input
              label="NFC read-back payload"
              value={readback}
              onChange={(e) => setReadback(e.target.value)}
              hint="Tap the card with your writer app's Read, then paste the URL it shows"
            />

            <Button variant="secondary" onClick={verify} disabled={!cardId || !readback || pending}>
              Verify read-back & sync state
            </Button>

            {message ? (
              <p className="text-sm text-hb-forest" role="status">
                {message}
              </p>
            ) : null}
          </>
        ) : null}
      </section>
    </div>
  );
}
