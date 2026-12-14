import { getConfig } from "@/config";
import { GoogleButton } from "@/components/auth/google-button";
import Link from "next/link";
import { LoginForm } from "@/components/auth/login-form";
import { AuthShell } from "@/components/auth/auth-shell";
import { getSessionProfile } from "@/lib/auth";
import { redirect } from "next/navigation";
import { homeFor } from "@/lib/roles";

export const metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; reset?: string; error?: string }>;
}) {
  const { next: rawNext, reset, error } = await searchParams;
  // Only same-site paths (blocks open redirects like //evil.com).
  const next = rawNext && /^\/(?!\/)/.test(rawNext) ? rawNext : undefined;
  const google = getConfig().features.google;
  const session = await getSessionProfile();
  if (session) {
    redirect(next || homeFor(session.role));
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in with your password or a one-time email code."
      panelTitle={<>Your card, your page, <em className="text-hb-goldSoft">every lead.</em></>}
      footer={
        <>
          New here?{" "}
          <Link href="/register" className="font-medium text-hb-ink underline underline-offset-4">
            Start a free trial
          </Link>
        </>
      }
    >
      {google ? <GoogleButton next={next || "/dashboard"} /> : null}
      {error === "google" ? (
        <p className="mb-3 text-sm text-hb-danger" role="alert">
          Google sign-in didn&apos;t complete. Please try again.
        </p>
      ) : null}
      <LoginForm nextPath={next} notice={reset ? "Password updated. Sign in with your new password." : undefined} />
    </AuthShell>
  );
}
