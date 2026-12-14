import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getConfig } from "@/config";
import { getDb } from "@/db";
import { CopyLink } from "@/components/plan/copy-link";
import { RenewPanel } from "@/components/plan/renew-panel";
import { PageHeader, SectionTitle } from "@/components/ui/page-header";
import { accessState } from "@/lib/access";
import { getSessionProfile } from "@/lib/auth";
import { referralHistory, referredCount } from "@/lib/referrals";
import { renewalQuote } from "@/lib/renewal";
import { getSettings } from "@/lib/settings";
import { appUrl } from "@/lib/utils";

export const metadata = { title: "Plan & referrals" };
export const dynamic = "force-dynamic";

const inr = (paise: number) => `₹${Math.round(paise / 100).toLocaleString("en-IN")}`;
const date = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

export default async function PlanPage() {
  const profile = await getSessionProfile();
  if (!profile) redirect("/login?next=/dashboard/plan");
  const db = getDb();
  const [access, quote, settings, history, referred] = await Promise.all([
    accessState(profile),
    renewalQuote(db, profile.user_id),
    getSettings(db),
    referralHistory(db, profile.user_id),
    referredCount(db, profile.user_id),
  ]);

  const h = await headers();
  const host = h.get("x-forwarded-host") || h.get("host");
  const origin = host ? `${h.get("x-forwarded-proto") || "http"}://${host}` : appUrl();
  const link = `${origin}/register?ref=${encodeURIComponent(profile.username)}`;
  const earned = history.filter((r) => r.kind === "EARN").reduce((a, r) => a + r.amount_paise, 0);
  const isClient = profile.role === "client";

  return (
    <div className="space-y-8">
      <PageHeader title="Plan & referrals" sub="Your yearly plan, referral credit and your invite link" />

      {!isClient ? (
        <p className="rounded-xl border border-hb-sand/80 bg-white p-5 text-sm text-stone-500">
          Plans and referrals are for customer accounts. Staff accounts don&apos;t need a plan.
        </p>
      ) : null}

      {isClient ? (
        <section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="rounded-xl border border-hb-sand/80 bg-white p-5">
            <SectionTitle>Your plan</SectionTitle>
            {access.kind === "paid" ? (
              <div className="mt-2">
                <p className="text-lg font-semibold text-hb-ink">Professional</p>
                <p className="text-sm text-stone-500">
                  {access.expiresAt
                    ? access.graceDaysLeft
                      ? `Ended ${date(access.expiresAt)}. Renew within ${access.graceDaysLeft} day(s) to stay live.`
                      : `Renews on ${date(access.expiresAt)}. Renewing early adds a full year to that date.`
                    : "Active"}
                </p>
              </div>
            ) : access.kind === "trial" ? (
              <div className="mt-2">
                <p className="text-lg font-semibold text-hb-ink">Free trial</p>
                <p className="text-sm text-stone-500">
                  {access.daysLeft} day(s) left. Activate a HighCard to get the Professional plan.
                </p>
              </div>
            ) : (
              <p className="mt-2 text-sm text-stone-500">No active plan.</p>
            )}
          </div>

          <div className="rounded-xl border border-hb-sand/80 bg-white p-5">
            <SectionTitle>Renew</SectionTitle>
            <div className="mt-3">
              {access.kind === "paid" ? (
                <RenewPanel
                  pricePaise={quote.pricePaise}
                  balancePaise={quote.balancePaise}
                  usablePaise={quote.usablePaise}
                  maxPercent={settings.referral_max_credit_percent}
                  enabled={getConfig().features.razorpay}
                />
              ) : (
                <p className="text-sm text-stone-500">Renewal opens once your HighCard is active.</p>
              )}
            </div>
          </div>
        </section>
      ) : null}

      {isClient && settings.referral_reward_inr > 0 ? (
        <section className="space-y-4">
          <SectionTitle>Refer and earn</SectionTitle>
          <div className="rounded-xl border border-hb-sand/80 bg-white p-5">
            <p className="text-sm text-stone-600">
              Share your link. When someone signs up with it and pays for their plan, you get{" "}
              <strong className="text-hb-ink">₹{settings.referral_reward_inr.toLocaleString("en-IN")}</strong> credit to use on your
              next renewal.
            </p>
            <div className="mt-4">
              <CopyLink url={link} />
            </div>
            <dl className="mt-5 grid grid-cols-3 divide-x divide-hb-sand/70 rounded-lg border border-hb-sand/70 text-center">
              {[
                ["Signed up", String(referred)],
                ["Earned", inr(earned)],
                ["Balance", inr(quote.balancePaise)],
              ].map(([k, v]) => (
                <div key={k} className="px-2 py-3">
                  <dt className="text-xs text-stone-500">{k}</dt>
                  <dd className="mt-0.5 text-lg font-semibold tabular-nums text-hb-ink">{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          {history.length ? (
            <ul className="divide-y divide-hb-sand/60 rounded-xl border border-hb-sand/80 bg-white">
              {history.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                  <span className="min-w-0">
                    <span className="block truncate text-hb-ink">
                      {r.kind === "EARN" ? `${r.name || "A customer"} paid for their plan` : "Used on a renewal"}
                    </span>
                    <span className="text-xs text-stone-500">{date(r.created_at)}</span>
                  </span>
                  <span className={`shrink-0 font-semibold tabular-nums ${r.amount_paise > 0 ? "text-hb-forest" : "text-stone-600"}`}>
                    {r.amount_paise > 0 ? "+" : "−"}
                    {inr(Math.abs(r.amount_paise))}
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
