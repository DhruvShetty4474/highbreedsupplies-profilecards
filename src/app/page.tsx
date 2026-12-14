import { planPricesFrom } from "@/components/plans/plan-cards";
import { ProductLanding } from "@/components/product/product-landing";
import { getDb } from "@/db";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "HighCard: NFC business card and live profile",
  description:
    "Tap your HighCard on any phone to open your page and save your contact. Leads, WhatsApp, QR and live edits. Start with a free trial.",
};

/** Public landing page (signed-in users use Sign in to reach their dashboard). */
export default async function HomePage() {
  const s = await getSettings(getDb());
  return <ProductLanding prices={planPricesFrom(s)} trialDays={s.free_trial_days} referralReward={s.referral_reward_inr} />;
}
