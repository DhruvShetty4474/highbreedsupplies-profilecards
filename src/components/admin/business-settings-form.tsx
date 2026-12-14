"use client";

import { btnPrimary } from "@/components/admin/page-header";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { BusinessSettings } from "@/lib/settings";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

export function BusinessSettingsForm({ settings }: { settings: BusinessSettings }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setMsg(null);
    const body = Object.fromEntries(new FormData(e.currentTarget));
    const res = await fetch("/api/admin/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setPending(false);
    const json = await res.json().catch(() => ({}));
    setMsg(res.ok ? { ok: true, text: "Saved" } : { ok: false, text: json.error || "Could not save" });
    if (res.ok) router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="rounded-xl border border-hb-sand/80 bg-white">
      <div className="divide-y divide-hb-sand/60">
        <SettingsGroup title="Plans & pricing" sub="Prices on the Product page. The Professional price is what customers pay at checkout and renewal">
          <Input
            name="card_price_inr"
            type="number"
            min={0}
            step="0.01"
            label="Professional plan (₹ per year, GST included)"
            hint="Charged at checkout and renewal. 0 = payments off. New orders only."
            defaultValue={settings.card_price_inr}
            required
          />
          <Input
            name="pro_list_price_inr"
            type="number"
            min={0}
            step="1"
            label="Professional old price (₹)"
            hint="Shown crossed out. 0 = hide."
            defaultValue={settings.pro_list_price_inr}
          />
          <Input
            name="ent_price_inr"
            type="number"
            min={0}
            step="1"
            label="Enterprise plan (₹ per year)"
            hint="Shown on the Product page (coming soon)."
            defaultValue={settings.ent_price_inr}
          />
          <Input
            name="ent_list_price_inr"
            type="number"
            min={0}
            step="1"
            label="Enterprise old price (₹)"
            hint="Shown crossed out. 0 = hide."
            defaultValue={settings.ent_list_price_inr}
          />
          <Input
            name="ent_per_employee_inr"
            type="number"
            min={0}
            step="1"
            label="Enterprise fee per employee (₹)"
            hint="Registration fee per employee."
            defaultValue={settings.ent_per_employee_inr}
          />
          <Input
            name="plan_days"
            type="number"
            min={0}
            step="1"
            max={1825}
            label="Plan length (days)"
            hint="Paid plans must be renewed after this."
            defaultValue={settings.plan_days}
          />
          <Input
            name="renewal_grace_days"
            type="number"
            min={0}
            step="1"
            max={60}
            label="Grace period after expiry (days)"
            hint="Profile stays live this long while they renew."
            defaultValue={settings.renewal_grace_days}
          />
          <Input
            name="gst_rate_percent"
            type="number"
            min={0}
            max={28}
            step="0.01"
            label="GST rate (%)"
            defaultValue={settings.gst_rate_percent}
            required
          />
          <Input
            name="card_cost_inr"
            type="number"
            min={0}
            step="0.01"
            label="Card cost price (₹)"
            hint="Used for gross profit in Reports."
            defaultValue={settings.card_cost_inr}
          />
          <Input
            name="free_trial_days"
            type="number"
            min={0}
            max={365}
            step="1"
            label="Free trial (days)"
            hint="For people who register without a card. 0 = no free trial."
            defaultValue={settings.free_trial_days}
            required
          />
        </SettingsGroup>

        <SettingsGroup title="Invoice details" sub="Printed as the seller on every invoice">
          <Input name="seller_name" label="Business name" defaultValue={settings.seller_name} required />
          <Input name="seller_gstin" label="Your GSTIN" placeholder="27ABCDE1234F1Z5" defaultValue={settings.seller_gstin} />
          <Input name="seller_phone" label="Phone" defaultValue={settings.seller_phone} />
          <Input name="seller_email" label="Email" type="email" defaultValue={settings.seller_email} />
          <Input name="hsn_code" label="HSN code" hint="852352 = smart cards" defaultValue={settings.hsn_code} />
          <div className="sm:col-span-2">
            <Textarea name="seller_address" label="Business address" rows={3} defaultValue={settings.seller_address} />
          </div>
        </SettingsGroup>

        <SettingsGroup title="Managers & activation codes" sub="How long a manager's code works and what each sale earns them">
          <Input
            name="code_ttl_seconds"
            type="number"
            min={10}
            max={86400}
            step="1"
            label="Activation code valid for (seconds)"
            hint="After this the code stops working and is hidden"
            defaultValue={settings.code_ttl_seconds}
          />
          <Input
            name="points_per_card"
            type="number"
            min={0}
            step="1"
            label="Manager points per card sold"
            hint="Earned for each card activated through them."
            defaultValue={settings.points_per_card}
            required
          />
        </SettingsGroup>

        <SettingsGroup title="Customer referrals" sub="Customers share their link; they earn credit when the person they referred makes a first payment">
          <Input
            name="referral_reward_inr"
            type="number"
            min={0}
            step="1"
            label="Credit per referral (₹)"
            hint="0 = referrals off."
            defaultValue={settings.referral_reward_inr}
          />
          <Input
            name="referral_max_credit_percent"
            type="number"
            min={0}
            step="1"
            max={100}
            label="Max credit per renewal (%)"
            hint="Most of one renewal that credit can pay for."
            defaultValue={settings.referral_max_credit_percent}
          />
        </SettingsGroup>

        <SettingsGroup title="Stock" sub="When Reports should warn that cards are running low">
          <Input
            name="reorder_level"
            type="number"
            min={0}
            step="1"
            label="Reorder level (cards)"
            hint="Reports flag stock at or below this."
            defaultValue={settings.reorder_level}
          />
        </SettingsGroup>

        <SettingsGroup title="Payment page terms" sub="Customers see this before they pay">
          <div className="sm:col-span-2">
            <Textarea name="terms_text" label="Terms & conditions" rows={5} defaultValue={settings.terms_text} required />
          </div>
        </SettingsGroup>
      </div>

      <div className="sticky bottom-0 flex flex-wrap items-center justify-end gap-3 rounded-b-xl border-t border-hb-sand/70 bg-white/95 px-5 py-3 backdrop-blur-sm sm:px-6">
        {msg ? (
          <p className={msg.ok ? "mr-auto text-sm text-hb-leaf" : "mr-auto text-sm text-hb-danger"} role="status">
            {msg.text}
          </p>
        ) : null}
        <button type="submit" disabled={pending} className={btnPrimary}>
          {pending ? "Saving…" : "Save changes"}
        </button>
      </div>
    </form>
  );
}

/** One settings group: label + description on the left, fields on the right (stacked on phones). */
function SettingsGroup({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
  return (
    <fieldset className="grid gap-4 px-5 py-5 sm:px-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-8">
      <legend className="sr-only">{title}</legend>
      <div aria-hidden>
        <p className="text-sm font-semibold text-hb-ink">{title}</p>
        <p className="mt-1 text-sm text-stone-500">{sub}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}
