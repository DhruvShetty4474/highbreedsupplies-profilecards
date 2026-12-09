"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/admin/managers", label: "Overview" },
  { href: "/admin/managers/payments", label: "Payments" },
  { href: "/admin/managers/cards", label: "Cards" },
  { href: "/admin/managers/customers", label: "Customers" },
  { href: "/admin/managers/payroll", label: "Payroll" },
];

/** Tabs that keep the current filter (?m=&r=&from=&to=) when switching. */
export function HubTabs({ badge }: { badge?: number }) {
  const pathname = usePathname();
  const qs = useSearchParams().toString();
  return (
    <nav aria-label="Managers sections" className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <ul className="flex min-w-max gap-1 border-b border-hb-sand">
        {TABS.map((t) => {
          const active = pathname === t.href;
          return (
            <li key={t.href}>
              <Link
                href={qs ? `${t.href}?${qs}` : t.href}
                scroll={false}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "hb-focus relative inline-flex items-center gap-1.5 px-3 py-2.5 text-sm font-semibold transition-colors sm:px-4",
                  active ? "text-hb-ink" : "text-hb-leaf hover:text-hb-forest"
                )}
              >
                {t.label}
                {t.label === "Payments" && badge ? (
                  <span className="rounded-full bg-hb-danger px-1.5 text-[11px] leading-5 text-white">{badge}</span>
                ) : null}
                <span
                  aria-hidden
                  className={cn(
                    "absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-hb-forest transition-transform duration-200",
                    active ? "scale-x-100" : "scale-x-0"
                  )}
                />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
