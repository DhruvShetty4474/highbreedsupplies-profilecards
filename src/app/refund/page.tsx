import { LegalPage, getBusiness } from "@/components/legal/legal-page";
import { RefundText } from "@/components/legal/policies";

export const metadata = { title: "Refund Policy" };
export const dynamic = "force-dynamic";

export default async function RefundPage() {
  const b = await getBusiness();
  return (
    <LegalPage title="Refund Policy" updated="6 December 2026" business={b}>
      <RefundText />
    </LegalPage>
  );
}
