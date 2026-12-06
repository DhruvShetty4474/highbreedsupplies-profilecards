import { LegalPage, getBusiness } from "@/components/legal/legal-page";

export const metadata = { title: "Privacy & Data Liability Policy" };
export const dynamic = "force-dynamic";

export default async function PrivacyPage() {
  const b = await getBusiness();
  return (
    <LegalPage title="Privacy & Data Liability Policy" updated="6 December 2026" business={b}>
      <h2>Information Collection &amp; Governing Law</h2>
      <p>
        We collect basic personal and technical information (such as your name, email address, billing
        details, and IP address) solely to process transactions and operate our website in accordance with
        the Information Technology (Reasonable Security Practices and Procedures and Sensitive Personal Data
        or Information) Rules, 2011 and the Digital Personal Data Protection Act, 2023.
      </p>

      <h2>Data Security &amp; Limitation of Data Liability</h2>
      <ul>
        <li>
          <strong>Inherent Internet Risks.</strong> No method of transmission over the internet or
          electronic storage is 100% secure. By using highfis.com, you acknowledge and accept this inherent
          risk.
        </li>
        <li>
          <strong>No Liability for Data Leaks.</strong> To the maximum extent permitted by applicable law,
          highfis.com is not liable or responsible if any personal, financial, or account data is leaked,
          hacked, intercepted, or accessed by unauthorized third parties. You submit your information and
          use our platform entirely at your own risk.
        </li>
      </ul>

      <h2>Governing Law &amp; Dispute Resolution</h2>
      <p>
        These policies shall be governed by and construed in accordance with the laws of India. Any
        disputes arising out of or in connection with these terms shall be subject to the exclusive
        jurisdiction of the competent courts in Maharashtra, India.
      </p>

      <h2>Changes to Policies</h2>
      <p>
        We reserve the right to update or modify these policies at any time without prior notice.
        Continued use of highfis.com after changes are posted constitutes your acceptance of the revised
        terms.
      </p>
    </LegalPage>
  );
}
