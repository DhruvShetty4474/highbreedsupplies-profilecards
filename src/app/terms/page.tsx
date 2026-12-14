import { LegalPage, getBusiness } from "@/components/legal/legal-page";
import { TermsText } from "@/components/legal/policies";
import { PlanCards, planPricesFrom } from "@/components/plans/plan-cards";
import { getDb } from "@/db";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Terms of Service" };
export const dynamic = "force-dynamic";

export default async function TermsPage() {
  const [b, settings] = await Promise.all([getBusiness(), getSettings(getDb())]);
  return (
    <LegalPage
      title="Terms of Service"
      updated="6 December 2026"
      business={b}
      after={
        <section id="plans" aria-labelledby="plans-title">
          <h2
            id="plans-title"
            className="mb-4 text-center font-display text-2xl text-hb-ink"
          >
            Plans
          </h2>
          <PlanCards prices={planPricesFrom(settings)} />
        </section>
      }
    >
      <TermsText />
    </LegalPage>
  );
}
