import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

const VARIANTS = {
  dark: "bg-hb-ink text-hb-fog [--icon-bg:theme(colors.hb.fog)] [--icon-fg:theme(colors.hb.ink)]",
  green: "bg-hb-forest text-white [--icon-bg:theme(colors.white)] [--icon-fg:theme(colors.hb.forest)]",
  gold: "bg-hb-goldSoft text-hb-ink [--icon-bg:theme(colors.hb.ink)] [--icon-fg:theme(colors.hb.goldSoft)]",
  light: "bg-hb-fog text-hb-ink [--icon-bg:theme(colors.hb.ink)] [--icon-fg:theme(colors.hb.fog)]",
  outline: "bg-white/60 text-hb-ink ring-1 ring-inset ring-hb-ink/15 backdrop-blur hover:ring-hb-ink/40 [--icon-bg:theme(colors.hb.ink)] [--icon-fg:theme(colors.hb.fog)]",
} as const;

/**
 * Pill button: the label rolls on hover, the arrow slides out and back in,
 * and (mouse only) it leans toward the pointer (see ProductMotion [data-magnetic]).
 */
export function Cta({
  href,
  children,
  variant = "dark",
  size = "md",
  icon = true,
  className = "",
  block = false,
}: {
  href: string;
  children: ReactNode;
  variant?: keyof typeof VARIANTS;
  size?: "sm" | "md" | "lg";
  icon?: boolean;
  className?: string;
  /** Full width: label centred, arrow pinned to the right. */
  block?: boolean;
}) {
  const h = size === "sm" ? "h-10 text-sm pl-4" : size === "lg" ? "h-14 text-base pl-7" : "h-12 text-[15px] pl-6";
  const pr = icon ? (size === "sm" ? "pr-1.5" : "pr-2") : size === "sm" ? "pr-4" : size === "lg" ? "pr-7" : "pr-6";
  const external = /^(mailto:|https?:)/.test(href);
  const inner = (
    <>
      <span className="hb-roll"><span data-text={typeof children === "string" ? children : undefined}>{children}</span></span>
      {icon ? (
        <span aria-hidden className={`hb-btn-icon ${size === "sm" ? "h-7 w-7" : "h-9 w-9"}`}>
          <ArrowUpRight className="hb-arrow-a h-4 w-4" />
          <ArrowUpRight className="hb-arrow-b h-4 w-4" />
        </span>
      ) : null}
    </>
  );
  const cls = block
    ? `hb-btn hb-btn-block hb-focus ${VARIANTS[variant]} ${size === "sm" ? "h-10 text-sm" : "h-12 text-[15px]"} w-full px-12 ${className}`
    : `hb-btn hb-focus ${VARIANTS[variant]} ${h} ${pr} ${className}`;
  return external ? (
    <a href={href} data-magnetic className={cls}>{inner}</a>
  ) : (
    <Link href={href} data-magnetic className={cls}>{inner}</Link>
  );
}
