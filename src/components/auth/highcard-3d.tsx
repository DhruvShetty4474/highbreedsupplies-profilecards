"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { HighbreedMark } from "@/components/brand/logo";

/**
 * The HighCard on the sign-in panel: CSS 3D (no WebGL). It floats slowly, tilts toward
 * the pointer with a moving light, and flips to its QR side on click / Enter.
 * One eased rAF loop writes transforms only (GPU-friendly) and sleeps when settled.
 * Reduced motion: no float or tilt; the flip is instant.
 */
export function HighCard3D() {
  const stage = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const light = useRef<HTMLDivElement>(null);
  const shadow = useRef<HTMLDivElement>(null);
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

  // One rAF loop eases every value toward its target (no CSS transitions to fight).
  const target = useRef({ rx: 9, ry: -16, lx: 0, ly: 0, sx: 0, flip: 0 });
  const cur = useRef({ ...target.current });
  const running = useRef(false);
  const reduced = useRef(false);

  const tick = useCallback(() => {
    const t = target.current;
    const c = cur.current;
    let moving = false;
    for (const k of Object.keys(t) as (keyof typeof t)[]) {
      const ease = k === "flip" ? 0.09 : 0.1;
      const d = t[k] - c[k];
      if (Math.abs(d) > 0.01) {
        c[k] += d * ease;
        moving = true;
      } else c[k] = t[k];
    }
    if (card.current) {
      card.current.style.transform = `rotateX(${c.rx}deg) rotateY(${c.ry + c.flip}deg) rotateZ(-4deg)`;
    }
    if (light.current) light.current.style.transform = `translate3d(${c.lx}%, ${c.ly}%, 0)`;
    if (shadow.current) shadow.current.style.transform = `translate3d(${c.sx}px, 0, 0)`;
    if (moving) frame.current = requestAnimationFrame(tick);
    else running.current = false;
  }, []);

  const kick = useCallback(() => {
    if (reduced.current) {
      cur.current = { ...target.current };
      running.current = true;
      tick();
      return;
    }
    if (!running.current) {
      running.current = true;
      frame.current = requestAnimationFrame(tick);
    }
  }, [tick]);

  useEffect(() => {
    reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    kick();
    return () => cancelAnimationFrame(frame.current);
  }, [kick]);

  useEffect(() => {
    target.current.flip = flipped ? 180 : 0;
    kick();
  }, [flipped, kick]);

  function onMove(e: React.PointerEvent) {
    if (e.pointerType !== "mouse" || !stage.current || reduced.current) return;
    const r = stage.current.getBoundingClientRect();
    const x = Math.max(-0.5, Math.min(0.5, (e.clientX - r.left) / r.width - 0.5));
    const y = Math.max(-0.5, Math.min(0.5, (e.clientY - r.top) / r.height - 0.5));
    Object.assign(target.current, { ry: -16 + x * 22, rx: 9 - y * 16, lx: x * 60, ly: y * 60, sx: -x * 28 });
    kick();
  }

  function onLeave() {
    Object.assign(target.current, { rx: 9, ry: -16, lx: 0, ly: 0, sx: 0 });
    kick();
  }

  const flip = () => setFlipped((f) => !f);

  return (
    <div
      ref={stage}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className="hb-card-stage relative flex w-full flex-col items-center py-6 [perspective:1200px]"
    >
      {/* ambient glow behind the card */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-64 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(232,195,90,0.22),transparent)] blur-2xl" />

      <div className="hb-card-float relative w-[340px] 2xl:w-[400px]">
        {/* floor shadow, moves opposite to the tilt */}
        <div className="hb-card-shadow absolute inset-x-8 -bottom-12 h-10"><div ref={shadow} className="h-full w-full rounded-[50%] bg-black/55 blur-2xl" /></div>

        <div
          ref={card}
          role="button"
          tabIndex={0}
          aria-pressed={flipped}
          aria-label={flipped ? "HighCard back with QR code. Turn over" : "HighCard. Turn over to see the QR code"}
          onClick={flip}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              flip();
            }
          }}
          className="hb-card hb-focus relative aspect-[1.586] cursor-pointer rounded-[18px] [transform-style:preserve-3d]"
        >
          {/* edge: stacked layers give the card real thickness */}
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="absolute inset-0 rounded-[18px]"
              style={{
                transform: `translateZ(${-i * 1.2}px)`,
                background: i === 3 ? "#8a6a14" : "#06261d",
              }}
            />
          ))}

          {/* FRONT */}
          <div className="absolute inset-0 overflow-hidden rounded-[18px] [backface-visibility:hidden]">
            {/* base material */}
            <div className="absolute inset-0 bg-[linear-gradient(140deg,#125240_0%,#0a3a2c_38%,#062a20_70%,#0b3d2f_100%)]" />
            {/* brushed texture */}
            <div className="absolute inset-0 opacity-[0.18] mix-blend-overlay [background:repeating-linear-gradient(100deg,rgba(255,255,255,0.35)_0px,rgba(255,255,255,0)_1px,rgba(0,0,0,0.25)_2px,rgba(255,255,255,0)_3px)]" />
            {/* faint brand pattern */}
            <svg className="absolute -right-10 -top-10 h-56 w-56 text-white/[0.04]" viewBox="0 0 100 100" aria-hidden="true">
              {[18, 30, 42, 54].map((r) => (
                <circle key={r} cx="50" cy="50" r={r} fill="none" stroke="currentColor" strokeWidth="1.2" />
              ))}
            </svg>
            {/* specular light that follows the pointer */}
            <div ref={light} className="pointer-events-none absolute -inset-1/2 will-change-transform [background:radial-gradient(circle_at_40%_35%,rgba(255,255,255,0.22),rgba(255,255,255,0.05)_18%,transparent_34%)]" />
            {/* rim light on the top edge + gold foil border */}
            <div className="absolute inset-0 rounded-[18px] shadow-[inset_0_1px_0_rgba(255,255,255,0.35),inset_0_-1px_0_rgba(0,0,0,0.4)]" />
            <div className="absolute inset-[7px] rounded-[12px] ring-1 ring-[#E8C35A]/25" />

            <div className="relative flex h-full flex-col justify-between p-6">
              <div className="flex items-start justify-between">
                <HighbreedMark size="sm" className="h-9 w-9 rounded-lg shadow-[0_2px_6px_rgba(0,0,0,0.35)]" />
                <svg viewBox="0 0 24 24" className="h-6 w-6 text-[#E8C35A] drop-shadow-[0_1px_1px_rgba(0,0,0,0.4)]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
                  <path d="M8.5 7.5a6 6 0 0 1 0 9M12 5a9.5 9.5 0 0 1 0 14M5 10a2.5 2.5 0 0 1 0 4" />
                </svg>
              </div>

              {/* EMV-style chip */}
              <svg viewBox="0 0 44 32" className="h-8 w-11 drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]" aria-hidden="true">
                <defs>
                  <linearGradient id="hb-chip" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#f7e09a" />
                    <stop offset="0.45" stopColor="#d6ad3c" />
                    <stop offset="1" stopColor="#9c7616" />
                  </linearGradient>
                </defs>
                <rect x="0.5" y="0.5" width="43" height="31" rx="5" fill="url(#hb-chip)" stroke="#7a5c10" strokeOpacity="0.5" />
                <g fill="none" stroke="#7a5c10" strokeOpacity="0.55" strokeWidth="0.9">
                  <path d="M0.5 11h13M0.5 21h13M30.5 11h13M30.5 21h13M13.5 0.5v31M30.5 0.5v31" />
                  <rect x="13.5" y="8" width="17" height="16" rx="3" />
                </g>
              </svg>

              <div className="flex items-end justify-between">
                <div>
                  <p className="bg-[linear-gradient(180deg,#fbe8a6_0%,#e2b94a_50%,#b8901f_100%)] bg-clip-text font-display text-xl tracking-wide text-transparent [filter:drop-shadow(0_1px_0_rgba(0,0,0,0.35))]">
                    HIGHBREED
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] tracking-[0.25em] text-white/55">HB 000 128</p>
                </div>
                <p className="text-[10px] font-medium text-[#E8C35A]/90">Tap or scan</p>
              </div>
            </div>
          </div>

          {/* BACK */}
          <div className="absolute inset-0 overflow-hidden rounded-[18px] [backface-visibility:hidden] [transform:rotateY(180deg)_translateZ(6.5px)]">
            <div className="absolute inset-0 bg-[linear-gradient(140deg,#0b3d2f_0%,#062a20_100%)]" />
            <div className="absolute inset-0 opacity-[0.18] mix-blend-overlay [background:repeating-linear-gradient(100deg,rgba(255,255,255,0.35)_0px,rgba(255,255,255,0)_1px,rgba(0,0,0,0.25)_2px,rgba(255,255,255,0)_3px)]" />
            <div className="absolute inset-x-0 top-5 h-9 bg-black/70" />
            <div className="absolute inset-0 rounded-[18px] shadow-[inset_0_1px_0_rgba(255,255,255,0.3)]" />
            <div className="relative flex h-full items-end gap-5 px-6 pb-5">
              <div className="grid h-[52%] shrink-0 aspect-square place-items-center rounded-lg bg-white p-1.5 shadow-[0_2px_8px_rgba(0,0,0,0.35)]">
                {qr ? (
                  <div className="h-full w-full [&_svg]:h-full [&_svg]:w-full" dangerouslySetInnerHTML={{ __html: qr }} />
                ) : null}
              </div>
              <div className="min-w-0 pb-1 text-white">
                <p className="font-display text-lg leading-tight">Scan or tap</p>
                <p className="mt-1 text-xs leading-relaxed text-white/60">Opens the owner&apos;s page on any phone. No app needed.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
