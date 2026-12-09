import { getSessionUser, requireAdminPage } from "@/lib/auth";
import { AccountSecurity } from "@/components/auth/account-security";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { redirect } from "next/navigation";
import { BusinessSettingsForm } from "@/components/admin/business-settings-form";
import { PageHeader } from "@/components/admin/page-header";
import { getDb } from "@/db";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Admin Settings" };

export default async function AdminSettingsPage() {
  const profile = await requireAdminPage();
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const business = await getSettings(getDb());

  return (
    <div className="max-w-3xl space-y-5">
      <PageHeader title="Settings" sub="Card price, invoice details and your own sign-in" />

      <section className="animate-fade-up rounded-xl border border-hb-sand/80 bg-white p-5 sm:p-6">
        <h2 className="text-base font-semibold text-hb-ink">Pricing &amp; invoices</h2>
        <p className="mb-5 mt-1 text-sm text-stone-500">
          What customers pay to activate a HighCard, and the seller details printed on every invoice
        </p>
        <BusinessSettingsForm settings={business} />
      </section>

      <section className="flex animate-fade-up flex-wrap items-center justify-between gap-3 rounded-xl border border-hb-sand/80 bg-white p-5 sm:p-6">
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-hb-ink">Your account</h2>
          <p className="mt-1 truncate text-sm text-stone-500">Signed in as {profile.email || profile.full_name}</p>
          {profile.role === "superadmin" ? (
            <p className="mt-2 text-xs text-stone-500">
              Factory writers call{" "}
              <code className="rounded bg-hb-fog px-1 ring-1 ring-hb-sand/70">/api/admin/cards/&#123;card_id&#125;/programming-data</code>{" "}
              with an admin session cookie.
            </p>
          ) : null}
        </div>
        <SignOutButton />
      </section>

      <div className="animate-fade-up">
        <AccountSecurity email={user.email} emailVerified={user.emailVerified} />
      </div>
    </div>
  );
}
