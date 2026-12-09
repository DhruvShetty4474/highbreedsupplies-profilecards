import Link from "next/link";
import { cn } from "@/lib/utils";

/** Managers and Payroll live under one sidebar entry; this switches between them. */
export function ManagerTabs({ active }: { active: "managers" | "payroll" }) {
  const tabs = [
    { key: "managers", href: "/admin/managers", label: "Managers" },
    { key: "payroll", href: "/admin/payroll", label: "Payroll" },
  ] as const;
  return (
    <nav aria-label="Managers sections" className="mb-6 inline-flex rounded-xl border border-hb-sand/80 bg-white p-1 shadow-soft">
      {tabs.map((t) => (
        <Link
          key={t.key}
          href={t.href}
          aria-current={active === t.key ? "page" : undefined}
          className={cn(
            "hb-focus rounded-lg px-4 py-2 text-sm font-semibold transition-colors",
            active === t.key ? "bg-hb-deep text-white" : "text-hb-forest hover:bg-hb-fog"
          )}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
