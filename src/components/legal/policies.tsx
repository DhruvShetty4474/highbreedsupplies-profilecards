import type { ReactNode } from "react";

/** Policy wording, shared by the public pages and the dashboard Help page. */
export function TermsText(): ReactNode {
  return (
    <>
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
    </>
  );
}

export function PrivacyText(): ReactNode {
  return (
    <>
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
    </>
  );
}

export function RefundText(): ReactNode {
  return (
    <>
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
    </>
  );
}

