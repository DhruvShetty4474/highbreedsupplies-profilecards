import { SignOutButton } from "@/components/auth/sign-out-button";
import { AccountSecurity } from "@/components/auth/account-security";
import { getSessionProfile, getSessionUser } from "@/lib/auth";
import { SUPPORT_EMAIL } from "@/lib/utils";
import { Mail, Phone } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PageHeader, btnSecondary } from "@/components/ui/page-header";

export const metadata = { title: "Account" };

export default async function DashboardSettingsPage() {
  const [profile, user] = await Promise.all([getSessionProfile(), getSessionUser()]);
  if (!profile || !user) redirect("/login");

  const box = "rounded-xl border border-hb-sand/80 bg-white p-5 sm:p-6";
  const link = "hb-focus rounded text-stone-600 underline-offset-4 transition-colors hover:text-hb-ink hover:underline";

  return (
    <div className="space-y-6">
      <PageHeader title="Account" sub="Your sign-in email, password and help" />

      <div className="grid animate-fade-up items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        {/* Left: who you are + help */}
        <div className="space-y-4 lg:sticky lg:top-6">
          <section className={box}>
            <p className="break-words text-base font-semibold text-hb-ink">{profile.full_name}</p>
            <p className="text-sm text-stone-500">@{profile.username}</p>
            <div className="mt-4 space-y-2 text-sm text-stone-600">
              {profile.phone ? (
                <p className="flex items-center gap-2">
                  <Phone className="h-4 w-4 shrink-0 text-stone-400" />
                  {profile.phone}
                </p>
              ) : null}
              {profile.email ? (
                <p className="flex min-w-0 items-center gap-2">
                  <Mail className="h-4 w-4 shrink-0 text-stone-400" />
                  <span className="truncate">{profile.email}</span>
                </p>
              ) : null}
            </div>
            <Link href="/dashboard/pages" className={`${btnSecondary} mt-5 w-full sm:w-auto`}>
              Customize profile
            </Link>
          </section>

          <section className={box}>
            <h2 className="text-sm font-semibold text-hb-ink">Help &amp; legal</h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <a href={`mailto:${SUPPORT_EMAIL}`} className="hb-focus rounded font-semibold text-hb-forest underline-offset-4 hover:underline">
                  {SUPPORT_EMAIL}
                </a>
              </li>
              <li>
                <Link href="/dashboard/help#terms" className={link}>Terms &amp; conditions</Link>
              </li>
              <li>
                <Link href="/dashboard/help#privacy" className={link}>Privacy policy</Link>
              </li>
              <li>
                <Link href="/dashboard/help#refund" className={link}>Refund policy</Link>
              </li>
            </ul>
            <div className="mt-5">
              <SignOutButton />
            </div>
          </section>
        </div>

        {/* Right: email, password, delete */}
        <div className="min-w-0">
          <AccountSecurity email={user.email} emailVerified={user.emailVerified} flat />
        </div>
      </div>
    </div>
  );
}
