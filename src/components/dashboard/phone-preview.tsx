"use client";

import { PublicProfileView } from "@/components/profile/public-profile";
import type { Profile } from "@/lib/types";
import { BatteryFull, Eye, EyeOff, Signal, Smartphone, Wifi } from "lucide-react";
import { DEFAULT_PROFILE_LAYOUT } from "@/lib/types";

/** A realistic phone: slim bezel, status bar around the notch, home indicator. */
export function PhoneFrame({ profile }: { profile: Profile }) {
  // Status bar sits over the cover photo (white) or over the page (dark) when the cover is hidden.
  const onCover = profile.layout?.show_hero ?? DEFAULT_PROFILE_LAYOUT.show_hero;
  const ink = onCover ? "text-white [text-shadow:0_1px_2px_rgba(0,0,0,0.35)]" : "text-hb-ink";
  return (
    <div className="hb-keep-light relative mx-auto w-[288px] rounded-[44px] bg-[#111816] p-[7px] shadow-[0_24px_48px_-24px_rgba(17,24,22,0.55)] ring-1 ring-black/5">
      {/* side buttons */}
      <span aria-hidden className="absolute -left-[2px] top-[104px] h-10 w-[2px] rounded-l bg-[#111816]" />
      <span aria-hidden className="absolute -left-[2px] top-[156px] h-10 w-[2px] rounded-l bg-[#111816]" />
      <span aria-hidden className="absolute -right-[2px] top-[132px] h-14 w-[2px] rounded-r bg-[#111816]" />
      <div className="relative h-[590px] overflow-hidden rounded-[37px] bg-hb-fog">
        {/* status bar + dynamic island */}
        <div aria-hidden className={`pointer-events-none absolute inset-x-0 top-0 z-20 flex h-9 items-center justify-between px-6 text-[11px] font-semibold tabular-nums ${ink}`}>
          <span>9:41</span>
          <span className="absolute left-1/2 top-[9px] h-[20px] w-[76px] -translate-x-1/2 rounded-full bg-[#111816]" />
          <span className="flex items-center gap-1">
            <Signal className="h-3 w-3" strokeWidth={2.5} />
            <Wifi className="h-3 w-3" strokeWidth={2.5} />
            <BatteryFull className="h-3.5 w-3.5" strokeWidth={2} />
          </span>
        </div>
        <div className={`h-full overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${onCover ? "" : "pt-9"}`}>
          <PublicProfileView profile={profile} preview compact />
        </div>
        {/* home indicator */}
        <div aria-hidden className="pointer-events-none absolute bottom-1.5 left-1/2 z-20 h-1 w-24 -translate-x-1/2 rounded-full bg-black/35" />
      </div>
    </div>
  );
}

export function PreviewToggle({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={open}
      className="hb-focus inline-flex h-10 items-center gap-1.5 rounded-lg border border-hb-sand bg-white px-3 text-xs font-semibold text-hb-forest transition-colors hover:bg-hb-fog"
    >
      {open ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
      {open ? "Hide preview" : "Show preview"}
    </button>
  );
}

/** Right-hand (desktop) or below-form (mobile) preview panel. */
export function PreviewPanel({ profile, onClose }: { profile: Profile; onClose: () => void }) {
  return (
    <aside className="w-full shrink-0 xl:sticky xl:top-6 xl:w-[340px] xl:self-start">
      <div className="overflow-hidden rounded-xl border border-hb-sand/80 bg-white">
        <div className="flex items-center justify-between border-b border-hb-sand/60 px-4 py-2.5">
          <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-hb-ink">
            <Smartphone className="h-4 w-4 text-stone-500" /> Live preview
          </p>
          <button
            type="button"
            onClick={onClose}
            className="hb-focus rounded-md px-2 py-1 text-xs font-semibold text-stone-500 transition-colors hover:bg-hb-fog hover:text-hb-ink"
          >
            Hide
          </button>
        </div>
        <div className="bg-[radial-gradient(circle_at_50%_30%,#ffffff_0%,#F4F1EA_70%)] px-4 py-6">
          <PhoneFrame profile={profile} />
        </div>
        <p className="border-t border-hb-sand/60 px-4 py-2.5 text-center text-xs text-stone-500">
          Updates as you type. Save to publish.
        </p>
      </div>
    </aside>
  );
}
