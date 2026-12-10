import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { DarkPreviewToggle } from "@/components/layout/dark-preview-toggle";

/** Sidebar footer shared by the customer and manager panels (same look as the admin one). */
export function SidebarAccount({
  name,
  sub,
  links = [],
}: {
  name: string;
  sub?: string;
  links?: { href: string; label: string }[];
}) {
  const initials = (name || "?").split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  return (
    <div className="space-y-3">
      <DarkPreviewToggle />
      {links.length ? (
        <ul className="space-y-0.5">
          {links.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                className="hb-focus flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-xs font-semibold text-hb-mint transition-colors hover:bg-white/10"
              >
                {l.label}
                <ArrowUpRight className="h-3.5 w-3.5 opacity-70" />
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="flex items-center gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-hb-gold text-xs font-bold text-hb-ink">
          {initials || "?"}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-white">{name}</p>
          {sub ? <p className="truncate text-xs text-white/55">{sub}</p> : null}
        </div>
        <SignOutButton variant="onDark" />
      </div>
    </div>
  );
}
