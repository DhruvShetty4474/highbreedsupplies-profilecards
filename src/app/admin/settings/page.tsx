import { getSessionUser, requireAdminPage } from "@/lib/auth";
import { AccountSecurity } from "@/components/auth/account-security";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { redirect } from "next/navigation";
import { BusinessSettingsForm } from "@/components/admin/business-settings-form";
import { PageHeader, SectionTitle } from "@/components/admin/page-header";
import { getDb } from "@/db";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Admin Settings" };

export default async function AdminSettingsPage() {
  const profile = await requireAdminPage();
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const business = await getSettings(getDb());

  return (
    <div className="max-w-5xl space-y-6">
      <PageHeader title="Settings" sub="Card price, invoice details, manager codes and your own sign-in" />

      <section className="animate-fade-up">
        <SectionTitle>Business</SectionTitle>
        <BusinessSettingsForm settings={business} />
      </section>

      <section className="animate-fade-up space-y-4 [animation-delay:60ms]">
        <SectionTitle>Your account</SectionTitle>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-hb-sand/80 bg-white p-5 sm:p-6">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-hb-ink">{profile.full_name || "Admin"}</p>
            <p className="mt-0.5 truncate text-sm text-stone-500">
              {profile.email || user.email} · {profile.role === "superadmin" ? "Super admin" : "Admin"}
            </p>
            {profile.role === "superadmin" ? (
              <p className="mt-2 text-xs text-stone-500">
                Factory writers call{" "}
                <code className="rounded bg-hb-fog px-1 ring-1 ring-hb-sand/70">/api/admin/cards/&#123;card_id&#125;/programming-data</code>{" "}
                with an admin session cookie.
              </p>
            ) : null}
          </div>
          <SignOutButton />
        </div>
        <AccountSecurity email={user.email} emailVerified={user.emailVerified} flat />
      </section>
    </div>
  );
}
