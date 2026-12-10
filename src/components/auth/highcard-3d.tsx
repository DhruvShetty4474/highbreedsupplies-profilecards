"use client";

import { useEffect, useRef, useState } from "react";
import { HighbreedMark } from "@/components/brand/logo";

/**
 * The HighCard on the sign-in panel: CSS 3D (no WebGL), a slow float and a gentle
 * tilt toward the pointer. Pure transforms on one element, so it stays on the GPU.
 * Click / Enter flips it to the QR side. Reduced motion: no float, no tilt.
 */
export function HighCard3D() {
  const stage = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const [flipped, setFlipped] = useState(false);
  const [qr, setQr] = useState<string | null>(null);

  // QR for the back face, loaded after first paint so it never slows the page.
  useEffect(() => {
    let live = true;
    import("@/lib/qr-design").then(({ brandedQrSvg }) => live && setQr(brandedQrSvg("https://highfis.com")));
    return () => {
      live = false;
    };
  }, []);

  function onMove(e: React.PointerEvent) {
    if (e.pointerType !== "mouse" || !stage.current || !card.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = stage.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const el = card.current!;
      el.style.setProperty("--ry", `${(-18 + x * 16).toFixed(2)}deg`);
      el.style.setProperty("--rx", `${(10 - y * 12).toFixed(2)}deg`);
      el.style.setProperty("--shine", `${(50 + x * 60).toFixed(1)}%`);
    });
  }

  function onLeave() {
    cancelAnimationFrame(frame.current);
    card.current?.style.removeProperty("--ry");
    card.current?.style.removeProperty("--rx");
    card.current?.style.removeProperty("--shine");
  }

  return (
    <div
      ref={stage}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      title="Click the card to turn it over"
      className="hb-card-stage flex w-full flex-col items-center py-6 [perspective:1100px]"
    >
      <div className="hb-card-float relative w-[340px] 2xl:w-[400px]">
        {/* floor shadow */}
        <div className="hb-card-shadow absolute inset-x-10 -bottom-10 h-8 rounded-[50%] bg-black/45 blur-xl" />
        <div
          ref={card}
          role="button"
          tabIndex={0}
          aria-pressed={flipped}
          aria-label={flipped ? "HighCard back: QR code. Click to turn over" : "HighCard. Click to turn over"}
          onClick={() => setFlipped((f) => !f)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setFlipped((f) => !f);
            }
          }}
          style={{ ["--flip" as string]: flipped ? "180deg" : "0deg" }}
          className="hb-card hb-focus relative aspect-[1.586] cursor-pointer rounded-2xl [transform-style:preserve-3d]"
        >
          {/* card edge (thickness) */}
          <div className="absolute inset-0 rounded-2xl bg-[#04170f] [transform:translateZ(-5px)]" />
          <div className="absolute inset-0 rounded-2xl bg-[#05201a] [transform:translateZ(-2.5px)]" />
          {/* front face */}
          <div className="absolute inset-0 overflow-hidden rounded-2xl bg-[linear-gradient(135deg,#0f4636_0%,#072a20_58%,#0b3a2d_100%)] p-6 ring-1 ring-white/10 [backface-visibility:hidden]">
            <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,transparent_calc(var(--shine,50%)-18%),rgba(255,255,255,0.10)_var(--shine,50%),transparent_calc(var(--shine,50%)+18%))] transition-[background] duration-200" />
            <div className="relative flex h-full flex-col justify-between">
              <div className="flex items-start justify-between">
                <HighbreedMark size="sm" className="h-9 w-9 rounded-lg" />
                <svg viewBox="0 0 24 24" className="h-6 w-6 text-[#E8C35A]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                  <path d="M8.5 7.5a6 6 0 0 1 0 9M12 5a9.5 9.5 0 0 1 0 14M5 10a2.5 2.5 0 0 1 0 4" />
                </svg>
              </div>
              <div className="h-8 w-11 rounded-md bg-[linear-gradient(135deg,#f3d77a,#b8901f)] shadow-[inset_0_0_0_1px_rgba(0,0,0,0.15)]" />
              <div className="flex items-end justify-between">
                <div>
                  <p className="font-display text-lg text-white">HIGHBREED</p>
                  <p className="font-mono text-[11px] tracking-widest text-white/50">HB000128</p>
                </div>
                <p className="text-[10px] font-medium text-[#E8C35A]">Tap or scan</p>
              </div>
            </div>
          </div>
          {/* back face */}
          <div className="absolute inset-0 flex items-center gap-5 overflow-hidden rounded-2xl bg-[linear-gradient(135deg,#0b3a2d_0%,#072a20_100%)] p-6 ring-1 ring-white/10 [backface-visibility:hidden] [transform:rotateY(180deg)_translateZ(6px)]">
            <div className="grid aspect-square h-full shrink-0 place-items-center rounded-xl bg-white p-2">
              {qr ? (
                <div className="h-full w-full [&_svg]:h-full [&_svg]:w-full" dangerouslySetInnerHTML={{ __html: qr }} />
              ) : null}
            </div>
            <div className="min-w-0 text-white">
              <p className="font-display text-lg leading-tight">Scan or tap</p>
              <p className="mt-1 text-xs leading-relaxed text-white/60">Opens the owner&apos;s page on any phone. No app needed.</p>
            </div>
          </div>
        </div>
      </div>
      <p className="mt-12 text-xs text-white/50">Click the card to turn it over</p>
    </div>
  );
}