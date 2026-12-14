import { getConfig } from "@/config";
import { GoogleButton } from "@/components/auth/google-button";
import { SignupForm } from "@/components/auth/signup-form";
import { AuthShell } from "@/components/auth/auth-shell";
import { getDb } from "@/db";
import { getSettings } from "@/lib/settings";
import { getSessionProfile } from "@/lib/auth";
import Link from "next/link";
import { redirect } from "next/navigation";
import { homeFor } from "@/lib/roles";
import { registrableCard } from "@/lib/access";

export const dynamic = "force-dynamic";
export const metadata = { title: "Create account" };

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ card?: string; next?: string; ref?: string }>;
}) {
  const sp = await searchParams;
  // Only same-site paths (blocks open redirects like //evil.com).
  if (sp.next && !/^\/(?!\/)/.test(sp.next)) sp.next = undefined;
  const activate = sp.card ? `/activate/${encodeURIComponent(sp.card)}` : null;
  const session = await getSessionProfile();
  if (session) redirect(activate || sp.next || homeFor(session.role));

  const loginHref = activate ? `/login?next=${encodeURIComponent(activate)}` : "/login";
  // Same page both ways: no card = free trial; a card link must be an unsold card.
  const cardOk = !sp.card || Boolean(await registrableCard(sp.card));
  const { free_trial_days: trialDays } = await getSettings(getDb());

  return (
    <AuthShell
      title="Create account"
      subtitle={
        activate
          ? "Create your account to activate this HighCard. We'll email you a code to confirm it's you."
          : `Free for ${trialDays} days. We'll email you a code to confirm it's you.`
      }
      panelTitle={<>Your page, live in <em className="text-hb-goldSoft">two minutes.</em></>}
      footer={
        <>
          Already have an account?{" "}
          <Link href={loginHref} className="font-medium text-hb-ink underline underline-offset-4">
            Sign in
          </Link>
        </>
      }
    >
      {!cardOk ? (
        <div className="rounded-lg bg-white px-5 py-5 text-sm leading-relaxed text-stone-600 ring-1 ring-hb-ink/10" role="status">
          <p className="font-semibold text-hb-ink">This HighCard can&apos;t be registered</p>
          <p className="mt-1">It&apos;s already in use or doesn&apos;t exist. If you bought this card, contact the person who sold it to you.</p>
        </div>
      ) : (
        <>
          {getConfig().features.google ? <GoogleButton next={activate ?? "/go"} /> : null}
          <SignupForm cardToken={sp.card} referrer={sp.ref} />
        </>
      )}
    </AuthShell>
  );
}
