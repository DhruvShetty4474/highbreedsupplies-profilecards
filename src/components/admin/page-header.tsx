import type { ReactNode } from "react";

/** Shared button looks for admin pages (same as the Overview header). */
export const btnPrimary =
  "hb-focus inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-hb-deep px-3.5 text-sm font-semibold text-white transition-[filter] hover:brightness-110 disabled:opacity-60";
export const btnSecondary =
  "hb-focus inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-hb-sand bg-white px-3.5 text-sm font-semibold text-hb-forest transition-colors hover:bg-hb-fog disabled:opacity-60";

/** Page title + one line of context + actions on the right. */
export function PageHeader({ title, sub, children }: { title: string; sub?: ReactNode; children?: ReactNode }) {
  return (
    <header className="flex animate-fade-up flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="font-display text-[1.375rem] leading-tight text-hb-ink sm:text-[1.75rem]">{title}</h1>
        {sub ? <p className="mt-1 max-w-2xl text-sm text-stone-500">{sub}</p> : null}
      </div>
      {children ? <div className="flex flex-wrap gap-2">{children}</div> : null}
    </header>
  );
}

/** Section heading used inside admin pages. */
export function SectionTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-2.5 flex items-baseline justify-between gap-3">
      <h2 className="text-[13px] font-semibold text-hb-forest">{children}</h2>
      {aside ? <div className="text-xs text-stone-500">{aside}</div> : null}
    </div>
  );
}

/** One strip of numbers (Overview style): cells share hairline borders. */
export function NumberStrip({ items, cols = "sm:grid-cols-3 lg:grid-cols-5" }: { items: { label: string; value: ReactNode }[]; cols?: string }) {
  return (
    <section
      aria-label="Key numbers"
      className={`grid animate-fade-up grid-cols-2 gap-px overflow-hidden rounded-xl border border-hb-sand/80 bg-hb-sand/60 ${cols}`}
    >
      {items.map((it, i) => (
        <div
          key={it.label}
          className={`flex flex-col bg-white px-4 py-3.5 sm:px-5 ${items.length % 2 && i === items.length - 1 ? "col-span-2 sm:col-span-1" : ""}`}
        >
          <span className="text-xs font-medium text-stone-500">{it.label}</span>
          <span className="mt-1 text-2xl font-semibold tabular-nums tracking-tight text-hb-ink">{it.value}</span>
        </div>
      ))}
    </section>
  );
}
