import { SignOutButton } from "@/components/auth/sign-out-button";
import { AccountSecurity } from "@/components/auth/account-security";
import { getSessionProfile, getSessionUser } from "@/lib/auth";
import { SUPPORT_EMAIL } from "@/lib/utils";
import { Mail, Phone } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

export const metadata = { title: "Account" };

export default async function DashboardSettingsPage() {
  const [profile, user] = await Promise.all([getSessionProfile(), getSessionUser()]);
  if (!profile || !user) redirect("/login");

  return (
    <div>
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-hb-leaf">Account</p>
        <h1 className="mt-1 font-display text-4xl text-hb-ink">Settings</h1>
      </header>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        {/* Left: who you are + help */}
        <div className="space-y-4 lg:sticky lg:top-6">
          <section className="rounded-2xl border border-hb-sand/80 bg-white p-5 shadow-soft sm:p-6">
            <p className="break-words font-display text-2xl text-hb-ink">{profile.full_name}</p>
            <p className="text-sm text-hb-leaf">@{profile.username}</p>
            <div className="mt-4 space-y-2 text-sm text-hb-leaf">
              {profile.phone ? (
                <p className="flex items-center gap-2">
                  <Phone className="h-4 w-4 shrink-0" />
                  {profile.phone}
                </p>
              ) : null}
              {profile.email ? (
                <p className="flex min-w-0 items-center gap-2">
                  <Mail className="h-4 w-4 shrink-0" />
                  <span className="truncate">{profile.email}</span>
                </p>
              ) : null}
            </div>
            <Link
              href="/dashboard/pages"
              className="mt-5 inline-flex h-11 w-full items-center justify-center rounded-xl bg-hb-mist px-4 text-sm font-semibold text-hb-action sm:w-auto"
            >
              Customize profile
            </Link>
          </section>

          <section className="rounded-2xl border border-hb-sand/80 bg-white p-5 shadow-soft sm:p-6">
            <h2 className="text-sm font-semibold text-hb-ink">Help &amp; legal</h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <a href={`mailto:${SUPPORT_EMAIL}`} className="font-semibold text-hb-action">
                  {SUPPORT_EMAIL}
                </a>
              </li>
              <li>
                <Link href="/terms" className="text-hb-leaf underline">Terms &amp; conditions</Link>
              </li>
              <li>
                <Link href="/privacy" className="text-hb-leaf underline">Privacy policy</Link>
              </li>
              <li>
                <Link href="/refund" className="text-hb-leaf underline">Refund policy</Link>
              </li>
            </ul>
            <div className="mt-5">
              <SignOutButton />
            </div>
          </section>
        </div>

        {/* Right: email, password, delete */}
        <div className="min-w-0">
          <AccountSecurity email={user.email} emailVerified={user.emailVerified} />
        </div>
      </div>
    </div>
  );
}
