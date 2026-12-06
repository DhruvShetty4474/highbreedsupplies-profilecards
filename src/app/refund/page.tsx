import { LegalPage, getBusiness } from "@/components/legal/legal-page";

export const metadata = { title: "Refund Policy" };
export const dynamic = "force-dynamic";

export default async function RefundPage() {
  const b = await getBusiness();
  return (
    <LegalPage title="Refund Policy" updated="6 December 2026" business={b}>
      <h2>Strict No-Refund Policy</h2>
      <ul>
        <li>
          <strong>All Sales Final.</strong> Every purchase, subscription, or transaction made on highfis.com
          is final.
        </li>
        <li>
          <strong>No Refunds or Exchanges.</strong> Subject to mandatory provisions under the Consumer
          Protection Act, 2019 and the Consumer Protection (E-Commerce) Rules, 2020, refunds are not
          eligible under any circumstances, including accidental purchases, change of mind, dissatisfaction
          with the product/service, or failure to cancel a recurring service before the billing date.
        </li>
        <li>
          <strong>Chargebacks.</strong> Initiating an unjustified chargeback or payment dispute constitutes
          a breach of these Terms and may result in permanent suspension from highfis.com and legal recovery
          actions.
        </li>
      </ul>

      <h2>Governing Law &amp; Dispute Resolution</h2>
      <p>
        These policies shall be governed by and construed in accordance with the laws of India. Any
        disputes arising out of or in connection with these terms shall be subject to the exclusive
        jurisdiction of the competent courts in Maharashtra, India.
      </p>
    </LegalPage>
  );
}
