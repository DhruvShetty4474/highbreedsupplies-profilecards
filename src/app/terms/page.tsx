import { LegalPage, getBusiness } from "@/components/legal/legal-page";
import { TermsText } from "@/components/legal/policies";

export const metadata = { title: "Terms of Service" };
export const dynamic = "force-dynamic";

export default async function TermsPage() {
  const b = await getBusiness();
  return (
    <LegalPage title="Terms of Service" updated="6 December 2026" business={b}>
      <TermsText />
    </LegalPage>
  );
}
