import { Check } from "lucide-react";

export type Plan = {
  name: string;
  note?: string;
  was?: string;
  price: string;
  period?: string;
  extra?: string;
  soon?: boolean;
  featured?: boolean;
  features: string[];
};

export type PlanPrices = {
  pro: number;
  proWas: number;
  ent: number;
  entWas: number;
  entPerEmployee: number;
  trialDays: number;
};

const rs = (n: number) => `₹${n.toLocaleString("en-IN")}`;

export function plans(p: PlanPrices): Plan[] {
  return [
  {
    name: "Free",
    note: `${p.trialDays}-day trial`,
    price: "₹0",
    features: [
      "Instant digital profile setup",
      "Contact form download",
      "Exchange contacts in a second",
      "Tap to call & WhatsApp",
      "Unique shareable profile URL",
      "Social media & website links",
    ],
  },
  {
    name: "Professional",
    // 0 in Settings = payments off: don't advertise ₹0.
    was: p.pro > 0 && p.proWas > p.pro ? rs(p.proWas) : undefined,
    price: p.pro > 0 ? rs(p.pro) : "Price on request",
    period: p.pro > 0 ? "/ year" : undefined,
    featured: true,
    features: [
      "Permanent profile unlock",
      "Physical Highfis NFC smart card",
      "Contact form download & lead capture",
      "Custom branded QR code",
      "Real-time profile updates",
      "Referral earnings",
      "Reseller dashboard & tools",
      "Business & portfolio showcase",
      "Priority onboarding & support",
    ],
  },
  {
    name: "Enterprise",
    was: p.ent > 0 && p.entWas > p.ent ? rs(p.entWas) : undefined,
    price: p.ent > 0 ? rs(p.ent) : "Price on request",
    period: p.ent > 0 ? "/ year" : undefined,
    extra: `Up to 100 employees + ${rs(p.entPerEmployee)} per employee registration`,
    soon: true,
    features: [
      "Unified company master profile",
      "Up to 100 employee profiles",
      "Streamlined employee onboarding",
      "Photo-verified check-in & check-out",
      "Live GPS location attendance",
      "Automated salary calculation",
      "Late mark & half-day tracking",
      "Centralised admin control panel",
      "Real-time attendance monitoring",
      "One-click payroll & attendance export",
      "Standardised brand identity",
      "Instant employee exit revocation",
      "Team lead capture & contact form download",
      "Multi-department organisation",
      "Dedicated enterprise account support",
    ],
  },
  ];
}

export function planPricesFrom(s: {
  card_price_inr: number;
  pro_list_price_inr: number;
  ent_price_inr: number;
  ent_list_price_inr: number;
  ent_per_employee_inr: number;
  free_trial_days: number;
}): PlanPrices {
  return {
    pro: s.card_price_inr,
    proWas: s.pro_list_price_inr,
    ent: s.ent_price_inr,
    entWas: s.ent_list_price_inr,
    entPerEmployee: s.ent_per_employee_inr,
    trialDays: s.free_trial_days,
  };
}

/** The three plans side by side (stacked on phones). Prices come from Admin → Settings. */
export function PlanCards({ prices, className = "" }: { prices: PlanPrices; className?: string }) {
  return (
    <div className={`grid gap-4 md:grid-cols-3 md:items-start ${className}`}>
      {plans(prices).map((p) => (
        <article
          key={p.name}
          data-plan
          className={`relative flex flex-col rounded-xl border bg-white p-5 ${
            p.featured ? "border-hb-forest ring-1 ring-hb-forest" : "border-hb-sand/80"
          }`}
        >
          <header className="flex items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-hb-ink">{p.name}</h3>
            {p.featured ? (
              <span className="rounded bg-hb-forest px-2 py-0.5 text-[11px] font-semibold text-white">Most popular</span>
            ) : p.soon ? (
              <span className="rounded bg-hb-fog px-2 py-0.5 text-[11px] font-semibold text-stone-600 ring-1 ring-hb-sand">Coming soon</span>
            ) : p.note ? (
              <span className="text-xs text-stone-500">{p.note}</span>
            ) : null}
          </header>
          <p className="mt-3 flex flex-wrap items-baseline gap-x-2">
            {p.was ? <s className="text-sm text-stone-400">{p.was}</s> : null}
            <span className={`font-display text-hb-ink ${p.price.startsWith("₹") ? "text-3xl" : "text-xl"}`}>{p.price}</span>
            {p.period ? <span className="text-sm text-stone-500">{p.period}</span> : null}
          </p>
          {p.extra ? <p className="mt-1 text-xs text-stone-500">{p.extra}</p> : null}
          <ul className="mt-4 space-y-2 border-t border-hb-sand/60 pt-4 text-sm text-stone-700">
            {p.features.map((f) => (
              <li key={f} className="flex gap-2">
                <Check aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-hb-forest" />
                <span>{f}</span>
              </li>
            ))}
          </ul>
        </article>
      ))}
    </div>
  );
}
