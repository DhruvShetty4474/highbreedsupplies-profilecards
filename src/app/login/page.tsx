import { getConfig } from "@/config";
import { GoogleButton } from "@/components/auth/google-button";
import Link from "next/link";
import { LoginForm } from "@/components/auth/login-form";
import { HighCard3D } from "@/components/auth/highcard-3d";
import { HighbreedMark, HighbreedWordmark } from "@/components/brand/logo";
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
    <>
      <main className="grid min-h-dvh lg:grid-cols-[1fr_1fr]">
        {/* Brand panel (desktop) */}
        <aside className="relative hidden overflow-hidden bg-[linear-gradient(160deg,#062E24_0%,#0B5C45_55%,#5E7A2C_88%,#B08A1A_115%)] lg:flex lg:flex-col lg:px-14 lg:py-12">
          <div className="flex items-center gap-3 text-white">
            <HighbreedMark size="sm" className="h-10 w-10 rounded-xl" />
            <div className="leading-tight">
              <p className="font-display text-lg">HIGHBREED</p>
              <p className="text-xs text-white/60">Supplies</p>
            </div>
          </div>

          <div className="mt-16 max-w-md">
            <h1 className="font-display text-[2.75rem] leading-[1.1] text-white">
              Your card, your page and every lead in one place
            </h1>
            <p className="mt-4 text-base leading-relaxed text-white/70">
              Tap your HighCard to share your page. Edit it any time here, and
              see everyone who saved your details.
            </p>
          </div>

          <div className="flex flex-1 items-center justify-center py-10">
            <HighCard3D />
          </div>

          <p className="text-xs text-white/50">
            © {new Date().getFullYear()} HIGHBREED Supplies · highfis.com
          </p>
        </aside>

        {/* Form panel */}
        <section className="flex flex-col justify-center bg-hb-fog px-5 py-10 sm:px-10 lg:px-16">
          <div className="mx-auto w-full max-w-[400px]">
            <div className="mb-8 lg:hidden">
              <HighbreedWordmark />
            </div>
            <h2 className="font-display text-[1.875rem] leading-tight text-hb-ink">
              Welcome back
            </h2>
            <p className="mt-1.5 text-sm text-stone-500">
              Sign in with your password or a one-time email code
            </p>
            <div className="mt-7 rounded-xl border border-hb-sand/80 bg-white p-5 sm:p-6 [&_input]:h-11 [&_input]:rounded-lg [&_input]:bg-white [&_label>span:first-child]:text-hb-ink [&_button[type=submit]]:h-11 [&_button[type=submit]]:rounded-lg">
              {google ? <GoogleButton next={next || "/dashboard"} /> : null}
              {error === "google" ? (
                <p className="mb-3 text-sm text-hb-danger" role="alert">
                  Google sign-in didn&apos;t complete. Please try again.
                </p>
              ) : null}
              <LoginForm
                nextPath={next}
                notice={
                  reset
                    ? "Password updated. Sign in with your new password."
                    : undefined
                }
              />
            </div>
            <nav className="mt-8 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-stone-500 [&_a:hover]:text-hb-ink [&_a]:transition-colors">
              <Link href="/privacy">Privacy</Link>
              <Link href="/terms">Terms</Link>
              <Link href="/product#plans">Plans</Link>
              <Link href="/refund">Refunds</Link>
              <a href="mailto:hifissupport@gmail.com">hifissupport@gmail.com</a>
            </nav>
          </div>
        </section>
      </main>
    </>
  );
}
