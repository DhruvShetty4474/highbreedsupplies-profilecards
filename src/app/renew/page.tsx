import { redirect } from "next/navigation";
import { getConfig } from "@/config";
import { getDb } from "@/db";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { HighbreedWordmark } from "@/components/brand/logo";
import { RenewPanel } from "@/components/plan/renew-panel";
import { accessState } from "@/lib/access";
import { getSessionProfile } from "@/lib/auth";
import { renewalQuote } from "@/lib/renewal";
import { getSettings } from "@/lib/settings";
import { homeFor } from "@/lib/roles";

export const dynamic = "force-dynamic";
export const metadata = { title: "Renew your plan" };

/** Where customers land when their yearly plan (and grace period) has ended. */
export default async function RenewPage() {
  const me = await getSessionProfile();
  if (!me) redirect("/login?next=/renew");
  const access = await accessState(me);
  if (access.kind !== "renew") redirect(homeFor(me.role));
  const db = getDb();
  const [quote, settings] = await Promise.all([renewalQuote(db, me.user_id), getSettings(db)]);

  return (
    <main className="grid min-h-dvh place-items-center bg-hb-mesh px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-hb-sand/80 bg-white p-6 shadow-soft sm:p-8">
        <HighbreedWordmark />
        <h1 className="mt-6 font-display text-3xl text-hb-ink">Your plan has ended</h1>
        <p className="mt-2 text-sm leading-relaxed text-stone-500">
          Your profile and contacts are safe, but your page is hidden until you renew. Renewing keeps everything
          exactly as it was for another year.
        </p>
        <div className="mt-6">
          <RenewPanel
            pricePaise={quote.pricePaise}
            balancePaise={quote.balancePaise}
            usablePaise={quote.usablePaise}
            maxPercent={settings.referral_max_credit_percent}
            enabled={getConfig().features.razorpay}
          />
        </div>
        <div className="mt-6 border-t border-hb-sand/70 pt-4 text-center">
          <SignOutButton />
        </div>
      </div>
    </main>
  );
}
