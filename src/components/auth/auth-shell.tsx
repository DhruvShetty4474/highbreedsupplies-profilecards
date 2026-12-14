import Link from "next/link";
import type { ReactNode } from "react";
import { HighbreedMark } from "@/components/brand/logo";
import { publicFontClass } from "@/components/brand/public-fonts";
import { HighCard3D } from "@/components/auth/highcard-3d";

/**
 * Sign in / register layout: a quiet brand panel (lg+) and a flat form column.
 * Form controls are normalised here so every auth form looks the same.
 */
export function AuthShell({
  title,
  subtitle,
  panelTitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: ReactNode;
  panelTitle: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <main className={`${publicFontClass} grid min-h-dvh bg-hb-fog lg:grid-cols-2`}>
      <aside className="hb-grain relative hidden overflow-hidden bg-hb-deep text-hb-fog lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
        <Link href="/" className="flex items-center gap-2.5" aria-label="HIGHBREED home">
          <HighbreedMark size="sm" className="h-9 w-9 rounded-xl" />
          <span className="font-display text-xl">Highbreed</span>
        </Link>
        <div className="flex flex-1 items-center justify-center py-10">
          <HighCard3D />
        </div>
        <div>
          <h1 className="max-w-md font-display text-5xl leading-[1.02] xl:text-6xl">{panelTitle}</h1>
          <p className="mt-6 text-sm text-hb-fog/45">© {new Date().getFullYear()} HIGHBREED Supplies</p>
        </div>
      </aside>

      <section className="flex flex-col px-5 py-8 sm:px-10 lg:px-16">
        <Link href="/" className="flex items-center gap-2.5 lg:hidden" aria-label="HIGHBREED home">
          <HighbreedMark size="sm" className="h-9 w-9 rounded-xl" />
          <span className="font-display text-xl text-hb-ink">Highbreed</span>
        </Link>
        <div className="mx-auto flex w-full max-w-[380px] flex-1 flex-col justify-center py-10">
          <h2 className="font-display text-[2.6rem] leading-none text-hb-ink">{title}</h2>
          {subtitle ? <p className="mt-3 text-[15px] leading-relaxed text-stone-500">{subtitle}</p> : null}
          <div
            className="mt-8 [&_button[type=submit]]:h-11 [&_button[type=submit]]:rounded-lg [&_button[type=submit]]:bg-hb-ink [&_button[type=submit]]:bg-none [&_button[type=submit]]:text-white [&_button[type=submit]]:shadow-none [&_button[type=submit]:hover]:bg-hb-forest [&_input]:h-11 [&_input]:rounded-lg [&_input]:border-hb-ink/15 [&_input]:bg-white [&_input:focus]:border-hb-ink/40 [&_label>span:first-child]:text-sm [&_label>span:first-child]:font-medium [&_label>span:first-child]:text-hb-ink"
          >
            {children}
          </div>
          {footer ? <div className="mt-8 text-center text-sm text-stone-500">{footer}</div> : null}
        </div>
        <nav className="flex flex-wrap justify-center gap-x-5 gap-y-1 text-xs text-stone-400 [&_a:hover]:text-hb-ink">
          <Link href="/#plans">Plans</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
          <a href="mailto:hifissupport@gmail.com">Support</a>
        </nav>
      </section>
    </main>
  );
}
