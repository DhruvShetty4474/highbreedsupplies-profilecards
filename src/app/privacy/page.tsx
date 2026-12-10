import { LegalPage, getBusiness } from "@/components/legal/legal-page";
import { PrivacyText } from "@/components/legal/policies";

export const metadata = { title: "Privacy & Data Liability Policy" };
export const dynamic = "force-dynamic";

export default async function PrivacyPage() {
  const b = await getBusiness();
  return (
    <LegalPage title="Privacy & Data Liability Policy" updated="6 December 2026" business={b}>
      <PrivacyText />
    </LegalPage>
  );
}
