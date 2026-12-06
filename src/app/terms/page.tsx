import { LegalPage, getBusiness } from "@/components/legal/legal-page";

export const metadata = { title: "Terms of Service" };
export const dynamic = "force-dynamic";

export default async function TermsPage() {
  const b = await getBusiness();
  return (
    <LegalPage title="Terms of Service" updated="6 December 2026" business={b}>
      <h2>Eligibility &amp; Access</h2>
      <ul>
        <li>
          <strong>No Age Limit.</strong> Our products and services have no age limit and are accessible to
          users of all ages. However, if a user is under the age of 18 (a minor under the Indian Majority
          Act, 1875), any purchase, payment, or submission of personal data must be authorized and
          supervised by a parent or legal guardian, as required under the Digital Personal Data Protection
          Act, 2023 (DPDP Act) and the Indian Contract Act, 1872.
        </li>
        <li>
          <strong>Prohibited Conduct.</strong> You agree not to misuse the website, attempt unauthorized
          access to our servers, or engage in activities prohibited under the Information Technology Act,
          2000.
        </li>
        <li>
          <strong>Intellectual Property.</strong> All content, logos, graphics, text, and software on
          highfis.com are the exclusive property of highfis.com and are protected under the Copyright Act,
          1957 and the Trade Marks Act, 1999.
        </li>
      </ul>

      <h2>Limitation of Liability</h2>
      <ul>
        <li>
          <strong>As-Is Basis.</strong> All products, services, and information provided on highfis.com are
          offered on an &quot;as-is&quot; and &quot;as-available&quot; basis without warranties of any kind,
          either express or implied.
        </li>
        <li>
          <strong>General Damages.</strong> To the fullest extent permitted under applicable Indian law,
          highfis.com shall not be liable for any direct, indirect, incidental, or consequential damages
          resulting from your use of, or inability to use, our website or services.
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
