/**
 * Admin-editable business settings (Admin → Settings), stored in D1's
 * app_settings table. Price and seller details are printed on invoices.
 */
import { inArray, sql } from "drizzle-orm";
import type { DB } from "@/db";
import * as schema from "@/db/schema";

export type BusinessSettings = {
  /** Professional plan price per year in rupees (GST included), charged at checkout and renewal. 0 = payments off. */
  card_price_inr: number;
  /** Professional "was" price shown crossed out (0 = hide). */
  pro_list_price_inr: number;
  /** Enterprise price per year shown on the Product page (display only). */
  ent_price_inr: number;
  /** Enterprise "was" price shown crossed out (0 = hide). */
  ent_list_price_inr: number;
  /** Enterprise per-employee registration fee (display only). */
  ent_per_employee_inr: number;
  /** How long a paid Professional plan lasts before it must be renewed. */
  plan_days: number;
  /** Days a customer keeps access after the plan ends, while they renew. */
  renewal_grace_days: number;
  /** Credit (₹) a customer earns when someone they referred makes their first payment. 0 = referrals off. */
  referral_reward_inr: number;
  /** Most of one renewal (%) that referral credit can pay for. */
  referral_max_credit_percent: number;
  /** GST rate in percent (18 for NFC cards). */
  gst_rate_percent: number;
  seller_name: string;
  seller_gstin: string;
  seller_address: string;
  seller_phone: string;
  seller_email: string;
  /** HSN code printed on the invoice (8523 52 = smart cards). */
  hsn_code: string;
  /** Short terms shown next to the checkbox on the payment page. */
  terms_text: string;
  /** Days a user who registered without a card can use the site for free. */
  free_trial_days: number;
  /** Incentive points a manager earns per card sold (activated). */
  points_per_card: number;
  /** Cost price of one card (₹), for gross profit in reports. */
  card_cost_inr: number;
  /** Stock level at which reports flag "Reorder". */
  reorder_level: number;
  /** Seconds a manager-generated activation code stays valid. */
  code_ttl_seconds: number;
};

export const DEFAULT_SETTINGS: BusinessSettings = {
  card_price_inr: 0,
  pro_list_price_inr: 2770,
  ent_price_inr: 3540,
  ent_list_price_inr: 5999,
  ent_per_employee_inr: 100,
  plan_days: 365,
  renewal_grace_days: 7,
  referral_reward_inr: 100,
  referral_max_credit_percent: 50,
  gst_rate_percent: 18,
  seller_name: "HIGHBREED SUPPLIES",
  seller_gstin: "",
  seller_address: "",
  seller_phone: "",
  seller_email: "",
  hsn_code: "852352",
  terms_text:
    "Payment is for one HIGHBREED NFC HighCard and its digital profile. " +
    "Cards are non-refundable once activated. Replacement cards are charged separately.",
  free_trial_days: 7,
  points_per_card: 10,
  card_cost_inr: 0,
  reorder_level: 30,
  code_ttl_seconds: 30,
};

const KEYS = Object.keys(DEFAULT_SETTINGS) as (keyof BusinessSettings)[];
const NUMERIC = new Set<keyof BusinessSettings>(["card_price_inr", "pro_list_price_inr", "ent_price_inr", "ent_list_price_inr", "ent_per_employee_inr", "plan_days", "renewal_grace_days", "referral_reward_inr", "referral_max_credit_percent", "gst_rate_percent", "free_trial_days", "points_per_card", "card_cost_inr", "reorder_level", "code_ttl_seconds"]);

export async function getSettings(db: DB): Promise<BusinessSettings> {
  const rows = await db
    .select()
    .from(schema.appSettings)
    .where(inArray(schema.appSettings.key, KEYS));
  const out: Record<string, unknown> = { ...DEFAULT_SETTINGS };
  for (const r of rows) {
    const k = r.key as keyof BusinessSettings;
    out[k] = NUMERIC.has(k) ? Number(r.value) || 0 : r.value;
  }
  return out as BusinessSettings;
}

export async function saveSettings(db: DB, patch: Partial<BusinessSettings>) {
  const now = new Date().toISOString();
  const writes = Object.entries(patch)
    .filter(([k, v]) => KEYS.includes(k as keyof BusinessSettings) && v !== undefined)
    .map(([key, v]) =>
      db
        .insert(schema.appSettings)
        .values({ key, value: String(v), updated_at: now })
        .onConflictDoUpdate({
          target: schema.appSettings.key,
          set: { value: sql`excluded.value`, updated_at: now },
        })
    );
  if (writes.length) await db.batch(writes as [(typeof writes)[0], ...typeof writes]);
}
