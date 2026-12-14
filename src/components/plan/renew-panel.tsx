"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type RazorpayResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type RazorpayCtor = new (o: Record<string, unknown>) => { open(): void; on(e: string, cb: () => void): void };

function loadRazorpay() {
  return new Promise<boolean>((resolve) => {
    const w = window as unknown as { Razorpay?: RazorpayCtor };
    if (w.Razorpay) return resolve(true);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

const inr = (paise: number) =>
  `₹${(paise / 100).toLocaleString("en-IN", { maximumFractionDigits: paise % 100 ? 2 : 0 })}`;

/**
 * Renew the yearly plan. Credit is opt-in: the customer sees what they could
 * save and ticks the box; the server works out the real amount again.
 */
export function RenewPanel({
  pricePaise,
  balancePaise,
  usablePaise,
  maxPercent,
  enabled,
}: {
  pricePaise: number;
  balancePaise: number;
  usablePaise: number;
  maxPercent: number;
  enabled: boolean;
}) {
  const router = useRouter();
  const [useCredit, setUseCredit] = useState(false);
  const [terms, setTerms] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const total = pricePaise - (useCredit ? usablePaise : 0);

  async function renew() {
    setError(null);
    setPending(true);
    const res = await fetch("/api/plan/renew", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ use_credit: useCredit, terms }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setPending(false);
      setError(json.error || "Could not start the payment.");
      return;
    }
    const w = window as unknown as { Razorpay?: RazorpayCtor };
    if (!(await loadRazorpay()) || !w.Razorpay) {
      setPending(false);
      setError("Couldn't load the payment window. Check your connection and try again.");
      return;
    }
    const r = json.razorpay;
    const rzp = new w.Razorpay({
      key: r.key,
      order_id: r.order_id,
      amount: r.amount,
      currency: r.currency,
      name: r.name,
      description: r.description,
      prefill: r.prefill,
      theme: { color: "#0B5C45" },
      modal: { ondismiss: () => setPending(false) },
      handler: async (resp: RazorpayResponse) => {
        const v = await fetch(`/api/orders/${json.order_id}/razorpay-verify`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(resp),
        });
        setPending(false);
        if (!v.ok) {
          setError("We couldn't confirm the payment yet. If money was deducted it will be confirmed within a few minutes.");
          return;
        }
        setDone(true);
        router.refresh();
      },
    });
    rzp.on("payment.failed", () => {
      setPending(false);
      setError("Payment failed or was cancelled. You can try again.");
    });
    rzp.open();
  }

  if (done) {
    return <p className="rounded-lg bg-hb-fog px-4 py-3 text-sm text-hb-forest">Thanks! Your plan is renewed.</p>;
  }
  if (!enabled || pricePaise <= 0) {
    return (
      <p className="rounded-lg bg-hb-fog px-4 py-3 text-sm text-stone-600">
        Online renewal isn&apos;t available yet. Write to hifissupport@gmail.com and we&apos;ll renew it for you.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {usablePaise > 0 ? (
        <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-hb-sand bg-hb-fog/60 p-3">
          <input
            type="checkbox"
            checked={useCredit}
            onChange={(e) => setUseCredit(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-hb-forest"
          />
          <span className="text-sm">
            <span className="font-medium text-hb-ink">Use {inr(usablePaise)} of your referral credit</span>
            <span className="block text-xs text-stone-500">
              You have {inr(balancePaise)}. Credit can pay up to {maxPercent}% of a renewal.
            </span>
          </span>
        </label>
      ) : balancePaise > 0 ? (
        <p className="text-xs text-stone-500">You have {inr(balancePaise)} credit, but it can&apos;t be used on this renewal.</p>
      ) : null}

      <dl className="space-y-1 text-sm">
        <div className="flex justify-between text-stone-600">
          <dt>Professional plan, 1 year</dt>
          <dd className="tabular-nums">{inr(pricePaise)}</dd>
        </div>
        {useCredit && usablePaise > 0 ? (
          <div className="flex justify-between text-hb-forest">
            <dt>Referral credit</dt>
            <dd className="tabular-nums">−{inr(usablePaise)}</dd>
          </div>
        ) : null}
        <div className="flex justify-between border-t border-hb-sand/70 pt-2 font-semibold text-hb-ink">
          <dt>You pay (GST included)</dt>
          <dd className="tabular-nums">{inr(total)}</dd>
        </div>
      </dl>

      <label className="flex items-start gap-2 text-xs text-stone-600">
        <input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} className="mt-0.5 h-4 w-4 accent-hb-forest" />
        <span>
          I agree to the <a href="/terms" target="_blank" className="underline">terms &amp; conditions</a>.
        </span>
      </label>

      {error ? <p role="alert" className="text-sm text-hb-danger">{error}</p> : null}

      <button
        type="button"
        onClick={renew}
        disabled={!terms || pending}
        className="hb-focus inline-flex h-11 w-full items-center justify-center rounded-lg bg-hb-forest px-5 text-sm font-semibold text-white transition-colors hover:bg-hb-ink disabled:opacity-50 sm:w-auto"
      >
        {pending ? "Opening payment…" : `Renew for ${inr(total)}`}
      </button>
    </div>
  );
}
