"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

export type ManagerCard = {
  card_id: string;
  status: "UNCLAIMED" | "RESERVED" | "ACTIVE" | "BLOCKED";
  customer: string | null;
  manager: string | null;
  activated_at: string | null;
  has_code: boolean;
};

export const CARD_STATUS: Record<ManagerCard["status"], { label: string; tone: "success" | "warn" | "danger" | "neutral" }> = {
  UNCLAIMED: { label: "Not active", tone: "neutral" },
  RESERVED: { label: "Awaiting payment", tone: "warn" },
  ACTIVE: { label: "Active", tone: "success" },
  BLOCKED: { label: "Deactivated", tone: "danger" },
};

/** Searchable list of the manager's cards; tap one to activate it with a one-time code. */
export function ManagerCardList({ cards, showManager }: { cards: ManagerCard[]; showManager: boolean }) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | ManagerCard["status"]>("all");
  const [open, setOpen] = useState<ManagerCard | null>(null);
  const [code, setCode] = useState<{ code: string; expires: string } | null>(null);
  const [actCode, setActCode] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [left, setLeft] = useState(0);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [approval, setApproval] = useState<string | null>(null);
  // Countdown for the short-lived code.
  useEffect(() => {
    if (!expiresAt) return;
    const tick = () => setLeft(Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000)));
    tick();
    const t = window.setInterval(tick, 250);
    return () => window.clearInterval(t);
  }, [expiresAt]);
  const expired = Boolean(actCode && expiresAt && left === 0);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const list = useMemo(() => {
    const needle = q.trim().toUpperCase().replace(/\s+/g, "");
    return cards.filter(
      (c) => (filter === "all" || c.status === filter) && (!needle || c.card_id.toUpperCase().includes(needle))
    );
  }, [cards, q, filter]);

  function show(c: ManagerCard) {
    setOpen(c);
    setCode(null);
    setActCode(null);
    setExpiresAt(null);
    setRemaining(null);
    setApproval(null);
    setError(null);
  }

  async function makeActivationCode() {
    if (!open) return;
    setPending(true);
    setError(null);
    setApproval(null);
    const res = await fetch(`/api/manager/cards/${open.card_id}/activation-code`, { method: "POST" });
    const j = await res.json().catch(() => ({}));
    setPending(false);
    if (!res.ok) {
      if (j.needs_approval) {
        setActCode(null);
        setApproval(j.error);
      } else setError(j.error || "Could not generate a code");
      return;
    }
    setActCode(j.code);
    setExpiresAt(Date.parse(j.expires_at));
    setRemaining(typeof j.remaining === "number" ? j.remaining : null);
  }

  async function activate() {
    if (!open) return;
    setPending(true);
    setError(null);
    const res = await fetch(`/api/manager/cards/${open.card_id}/code`, { method: "POST" });
    const j = await res.json().catch(() => ({}));
    setPending(false);
    if (!res.ok) {
      setError(j.error || "Could not generate a code");
      return;
    }
    setCode({
      code: j.code,
      expires: new Date(j.expires_at).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" }),
    });
  }

  const counts = (s: ManagerCard["status"]) => cards.filter((c) => c.status === s).length;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <label className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-hb-leaf" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search card number, e.g. HB000007"
            className="hb-focus h-11 w-full rounded-2xl border border-hb-sand bg-white pl-9 pr-3 text-base text-hb-ink"
            inputMode="text"
            autoCapitalize="characters"
          />
        </label>
        <div className="flex flex-wrap gap-1.5 text-xs font-semibold">
          {(["all", "UNCLAIMED", "RESERVED", "ACTIVE", "BLOCKED"] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`rounded-full px-3 py-1.5 ${filter === f ? "bg-hb-action text-white" : "bg-white text-hb-forest border border-hb-sand"}`}
            >
              {f === "all" ? `All (${cards.length})` : `${CARD_STATUS[f].label} (${counts(f)})`}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 overflow-hidden rounded-2xl border border-hb-sand/80 bg-white shadow-soft">
        {list.length === 0 ? (
          <p className="p-6 text-sm text-hb-leaf">
            {cards.length === 0 ? "No cards have been allotted to you yet. Ask the admin to assign a batch." : "No cards match."}
          </p>
        ) : (
          <ul className="divide-y divide-hb-sand/70">
            {list.map((c) => (
              <li key={c.card_id}>
                <button
                  type="button"
                  onClick={() => show(c)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-hb-mist/50"
                >
                  <span className="min-w-0">
                    <span className="block font-mono font-semibold text-hb-ink">{c.card_id}</span>
                    <span className="block truncate text-xs text-hb-leaf">
                      {c.customer ?? "No customer yet"}
                      {showManager ? ` · Manager: ${c.manager ?? "none"}` : ""}
                    </span>
                  </span>
                  <Badge tone={CARD_STATUS[c.status].tone}>{CARD_STATUS[c.status].label}</Badge>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Sheet open={!!open} onClose={() => setOpen(null)} title={open ? `Card ${open.card_id}` : ""} className="max-w-md">
        {open ? (
          <div className="space-y-4 text-sm text-hb-forest">
            <div className="flex items-center justify-between">
              <span>Status</span>
              <Badge tone={CARD_STATUS[open.status].tone}>{CARD_STATUS[open.status].label}</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span>Customer</span>
              <span className="font-semibold text-hb-ink">{open.customer ?? "—"}</span>
            </div>
            {open.status === "RESERVED" ? (
              code ? (
                <div className="rounded-2xl bg-hb-mist px-4 py-5 text-center">
                  <p className="text-xs uppercase tracking-[0.14em] text-hb-leaf">Read this code to the customer</p>
                  <p className="mt-2 font-mono text-4xl font-bold tracking-[0.3em] text-hb-deep">{code.code}</p>
                  <p className="mt-2 text-xs text-hb-leaf">
                    They enter it on their payment page (Cash). Valid until {code.expires}, one use only.
                  </p>
                </div>
              ) : (
                <>
                  <p>
                    The customer has registered this card. Once you&apos;ve received the payment, press
                    <b> Activate</b> to get a one-time code for them.
                  </p>
                  <Button type="button" onClick={activate} disabled={pending} className="w-full">
                    {pending ? "Generating…" : "Activate"}
                  </Button>
                </>
              )
            ) : (
              open.status === "UNCLAIMED" ? (
                actCode ? (
                  <div className="rounded-2xl bg-hb-mist px-4 py-5 text-center">
                    <p className="text-xs uppercase tracking-[0.14em] text-hb-leaf">Activation code for {open.card_id}</p>
                    <p className={`mt-2 font-mono text-4xl font-bold tracking-[0.3em] ${expired ? "text-hb-leaf/50 line-through" : "text-hb-deep"}`}>{actCode}</p>
                    <p className={`mt-2 text-sm font-semibold ${expired ? "text-hb-danger" : left <= 10 ? "text-orange-700" : "text-hb-forest"}`}>
                      {expired ? "Expired" : `Valid for ${left}s`}
                    </p>
                    {remaining !== null ? (
                      <p className="mt-1 text-xs text-hb-leaf">
                        {remaining > 0 ? `${remaining} more code${remaining === 1 ? "" : "s"} allowed for this card` : "Next code needs admin approval"}
                      </p>
                    ) : null}

                    <button type="button" onClick={makeActivationCode} disabled={pending} className="mt-3 text-xs font-semibold text-hb-action">
                      {pending ? "…" : remaining === 0 ? "Request another code" : "Generate a new code"}
                    </button>
                  </div>
                ) : (
                  <>

                    {approval ? (
                      <p className="rounded-xl bg-orange-50 px-4 py-3 text-sm text-orange-800 ring-1 ring-orange-200">{approval}</p>
                    ) : null}
                    <Button type="button" onClick={makeActivationCode} disabled={pending} className="w-full">
                      {pending ? "Generating…" : approval ? "Check again" : "Generate activation code"}
                    </Button>
                  </>
                )
              ) : (
              <p className="rounded-xl bg-hb-mist/70 px-4 py-3 text-xs">
                {open.status === "ACTIVE"
                    ? "This card is active and live."
                    : "This card has been deactivated by the admin."}
              </p>
              )
            )}
            {error ? (
              <p className="text-hb-danger" role="alert">
                {error}
              </p>
            ) : null}
          </div>
        ) : null}
      </Sheet>
    </div>
  );
}
