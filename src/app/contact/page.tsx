import { LegalPage, getBusiness } from "@/components/legal/legal-page";

export const metadata = { title: "Contact us" };
export const dynamic = "force-dynamic";

/** The Contact & Grievance Officer block is added by LegalPage on every policy page. */
export default async function ContactPage() {
  const b = await getBusiness();
  return (
    <LegalPage title="Contact us" updated="6 December 2026" business={b}>
      <p>
        Questions about your HighCard, an order or your account? Write or call us and we&apos;ll get back
        to you.
      </p>
    </LegalPage>
  );
}
