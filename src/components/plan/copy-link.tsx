"use client";

import { Check, Copy, Share2 } from "lucide-react";
import { useState } from "react";

/** Referral link with copy + native share (where the phone supports it). */
export function CopyLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    await navigator.clipboard.writeText(url).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }
  async function share() {
    if (navigator.share) await navigator.share({ title: "Get your HighCard", url }).catch(() => {});
    else void copy();
  }
  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <input
        readOnly
        value={url}
        aria-label="Your referral link"
        onFocus={(e) => e.currentTarget.select()}
        className="hb-focus h-10 min-w-0 flex-1 rounded-lg border border-hb-sand bg-hb-fog/60 px-3 font-mono text-xs text-hb-ink"
      />
      <div className="flex gap-2">
        <button type="button" onClick={copy} className="hb-focus inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border border-hb-sand bg-white px-3 text-sm font-medium text-hb-ink hover:border-hb-leaf/40 sm:flex-none">
          {copied ? <Check className="h-4 w-4 text-hb-forest" /> : <Copy className="h-4 w-4" />}
          {copied ? "Copied" : "Copy"}
        </button>
        <button type="button" onClick={share} className="hb-focus inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg bg-hb-forest px-3 text-sm font-semibold text-white hover:bg-hb-ink sm:flex-none">
          <Share2 className="h-4 w-4" /> Share
        </button>
      </div>
    </div>
  );
}
