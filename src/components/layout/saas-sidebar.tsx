"use client";

import { HighbreedMark } from "@/components/brand/logo";
import { cn } from "@/lib/utils";
import {
  Banknote,
  BarChart3,
  FileText,
  ReceiptText,
  Wallet,
  Cpu,
  CreditCard,
  LayoutDashboard,
  Menu,
  Settings,
  Share2,
  Users,
  Wrench,
  X,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export type SidebarIconName =
  | "layoutDashboard"
  | "wrench"
  | "creditCard"
  | "users"
  | "settings"
  | "cpu"
  | "share"
  | "banknote"
  | "fileText"
  | "chart"
  | "receipt"
  | "wallet";

const ICONS: Record<SidebarIconName, LucideIcon> = {
  layoutDashboard: LayoutDashboard,
  wrench: Wrench,
  creditCard: CreditCard,
  users: Users,
  settings: Settings,
  cpu: Cpu,
  share: Share2,
  banknote: Banknote,
  fileText: FileText,
  chart: BarChart3,
  receipt: ReceiptText,
  wallet: Wallet,
};

export type SidebarItem = {
  href: string;
  label: string;
  icon: SidebarIconName;
  exact?: boolean;
  description?: string;
  /** Optional group heading; consecutive items with the same section are grouped. */
  section?: string;
  /** Extra path prefixes that also mark this item active (e.g. Payroll under Managers). */
  matches?: string[];
};

export function SaasSidebar({
  items,
  footer,
  title,
  subtitle,
}: {
  items: SidebarItem[];
  footer?: React.ReactNode;
  title?: string;
  subtitle?: string;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const nav = (
    <nav
      aria-label="Main"
      className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto overscroll-contain px-3 py-3"
    >
      {items.map((item, idx) => {
        const under = (h: string) => pathname === h || pathname.startsWith(`${h}/`);
        const active = item.exact
          ? pathname === item.href
          : under(item.href) || (item.matches?.some(under) ?? false);
        const Icon = ICONS[item.icon] ?? LayoutDashboard;
        const showSection =
          item.section && item.section !== items[idx - 1]?.section;
        return (
          <div key={item.href}>
            {showSection ? (
              <p
                className={cn(
                  "px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/40",
                  idx === 0 ? "pt-1" : "pt-4"
                )}
              >
                {item.section}
              </p>
            ) : null}
            <Link
              href={item.href}
              title={item.description}
              aria-current={active ? "page" : undefined}
              onClick={() => setOpen(false)}
              className={cn(
                "group hb-focus relative flex items-center gap-3 rounded-xl px-3 py-2 transition-colors duration-150",
                active
                  ? "bg-white text-hb-ink shadow-soft"
                  : "text-white/80 hover:bg-white/10 hover:text-white"
              )}
            >
              {active ? (
                <span className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-hb-gold" />
              ) : null}
              <span
                className={cn(
                  "grid h-8 w-8 shrink-0 place-items-center rounded-lg",
                  active
                    ? "bg-hb-gold text-hb-ink"
                    : "bg-white/10 text-hb-goldSoft transition-transform duration-150 group-hover:scale-105"
                )}
              >
                <Icon className="h-4 w-4" />
              </span>
              <span className="min-w-0 truncate text-sm font-semibold tracking-wide">
                {item.label}
              </span>
            </Link>
          </div>
        );
      })}
    </nav>
  );

  const brand = (
    <div className="border-b border-white/10 px-5 py-4">
      <div className="flex items-center gap-3">
        <HighbreedMark size="sm" className="rounded-xl shadow-none" />
        <div className="min-w-0">
          <p className="font-display text-lg tracking-tight text-white">
            HIGHBREED
          </p>
          <p className="truncate text-[10px] uppercase tracking-[0.2em] text-hb-goldSoft/90">
            {title || "Workspace"}
          </p>
        </div>
      </div>
      {subtitle ? (
        <p className="mt-2 hidden text-xs leading-relaxed text-white/55 xl:block">
          {subtitle}
        </p>
      ) : null}
    </div>
  );

  // Policies + contact, available from every signed-in panel.
  const legal = (
    <nav aria-label="Legal" className="mt-3 flex items-center gap-x-3 text-[11px] text-white/50">
      <Link href="/privacy" className="hover:text-white">Privacy</Link>
      <span aria-hidden>·</span>
      <Link href="/terms" className="hover:text-white">Terms</Link>
      <span aria-hidden>·</span>
      <Link href="/contact" className="hover:text-white">Contact</Link>
    </nav>
  );

  return (
    <>
      {/* Mobile / tablet top bar */}
      <div className="sticky top-0 z-40 flex items-center justify-between border-b border-hb-sand/70 bg-white/95 px-4 py-3 shadow-sm backdrop-blur lg:hidden">
        <div className="flex items-center gap-2.5">
          <HighbreedMark size="sm" className="h-9 w-9 rounded-xl" />
          <div>
            <p className="text-sm font-semibold text-hb-ink">HIGHBREED</p>
            <p className="text-[10px] uppercase tracking-[0.16em] text-hb-leaf">
              {title}
            </p>
          </div>
        </div>
        <button
          type="button"
          className="hb-focus grid h-11 w-11 place-items-center rounded-2xl border border-hb-sand bg-hb-fog"
          onClick={() => setOpen(true)}
          aria-label="Open navigation"
        >
          <Menu className="h-5 w-5 text-hb-forest" />
        </button>
      </div>

      {/* Mobile drawer */}
      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="hb-fade absolute inset-0 bg-hb-ink/50 backdrop-blur-[2px]"
            aria-label="Close navigation"
            onClick={() => setOpen(false)}
          />
          <aside className="hb-slide relative flex h-full w-[min(88vw,300px)] flex-col overflow-hidden bg-hb-sidebar shadow-lift">
            <div className="flex shrink-0 items-start justify-between">
              <div className="flex-1">{brand}</div>
              <button
                type="button"
                className="m-3 grid h-9 w-9 place-items-center rounded-xl bg-white/10 text-white"
                onClick={() => setOpen(false)}
                aria-label="Close navigation"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {nav}
            <div className="shrink-0 border-t border-white/10 bg-black/20 p-4 text-white">
              {footer}
              {legal}
            </div>
          </aside>
        </div>
      ) : null}

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[280px] flex-col bg-hb-sidebar lg:flex xl:w-[300px]">
        {brand}
        {nav}
        <div className="shrink-0 border-t border-white/10 bg-black/15 px-4 pb-5 pt-4 text-white">
          {footer}
          {legal}
        </div>
      </aside>
    </>
  );
}
