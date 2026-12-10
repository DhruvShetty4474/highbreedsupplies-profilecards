"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { HighbreedMark } from "@/components/brand/logo";

/**
 * The HighCard on the sign-in panel: CSS 3D (no WebGL), brushed metal on both faces.
 * It follows the mouse anywhere on the page; one eased rAF loop writes the tilt and a few
 * CSS variables (--lx/--ly light position, --la sheen angle, --lb back-face light) that
 * drive the reflections, and moves a two-layer floor shadow. The loop sleeps when settled.
 * Click / Enter flips it to the QR side. Reduced motion: no float or tilt, instant flip.
 */
const REST = { x: -0.75, y: -0.6 }; // matches the .hb-card resting pose in globals.css

/** "metal" = brushed anodized metal; "classic" = the earlier green card. Both style front and back. */
export type CardFinish = "metal" | "classic";
/** Change this to switch the card used on the sign-in page. */
export const DEFAULT_CARD_FINISH: CardFinish = "classic";

const EDGE: Record<CardFinish, (i: number) => string> = {
  metal: () => "linear-gradient(135deg,#c9d3cf 0%,#5b6b65 35%,#e9efe9 55%,#46554f 80%,#a9b6b0 100%)",
  classic: (i) => (i === 3 ? "#8a6a14" : "#06261d"),
};

export function HighCard3D({ finish = DEFAULT_CARD_FINISH }: { finish?: CardFinish }) {
  const Surface = finish === "metal" ? MetalSurface : ClassicSurface;
  const stage = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const contact = useRef<HTMLDivElement>(null);
  const ambient = useRef<HTMLDivElement>(null);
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

  // x/y: pointer position relative to the card, -1..1. Everything else is derived from them.
  const target = useRef({ x: REST.x, y: REST.y, flip: 0 });
  const cur = useRef({ ...target.current });
  const running = useRef(false);
  const reduced = useRef(false);

  const tick = useCallback(() => {
    const t = target.current;
    const c = cur.current;
    let moving = false;
    for (const k of ["x", "y", "flip"] as const) {
      const d = t[k] - c[k];
      if (Math.abs(d) > (k === "flip" ? 0.05 : 0.0005)) {
        c[k] += d * (k === "flip" ? 0.09 : 0.1);
        moving = true;
      } else c[k] = t[k];
    }
    const { x, y, flip } = c;
    const el = card.current;
    if (el) {
      el.style.transform = `rotateX(${-y * 14}deg) rotateY(${x * 20 + flip}deg) rotateZ(-3deg)`;
      // the light sits where the pointer is: reflections sweep across the metal as it tilts
      el.style.setProperty("--lx", `${50 + x * 55}%`);
      el.style.setProperty("--ly", `${50 + y * 55}%`);
      el.style.setProperty("--lb", `${50 - x * 55}%`); // mirrored for the back face
      el.style.setProperty("--la", `${Math.atan2(y, x) * (180 / Math.PI) + 90}deg`);
      el.style.setProperty("--lk", `${0.55 + Math.min(1, Math.hypot(x, y)) * 0.45}`);
    }
    // shadow falls away from the light: tight contact shadow + wide soft ambient one
    const lift = Math.min(1, Math.hypot(x, y));
    if (contact.current) {
      contact.current.style.transform = `translate3d(${-x * 14}px, ${-y * 6}px, 0) scaleX(${1 - lift * 0.08})`;
      contact.current.style.opacity = `${0.75 - lift * 0.2}`;
    }
    if (ambient.current) {
      ambient.current.style.transform = `translate3d(${-x * 40}px, ${8 - y * 14}px, 0) scale(${1 + lift * 0.12})`;
      ambient.current.style.opacity = `${0.45 + lift * 0.15}`;
    }
    if (moving) frame.current = requestAnimationFrame(tick);
    else running.current = false;
  }, []);

  const kick = useCallback(() => {
    if (reduced.current) {
      cur.current = { ...target.current };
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
    if (reduced.current) return () => cancelAnimationFrame(frame.current);

    // track the mouse across the whole page, not only over the card
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !stage.current) return;
      const r = stage.current.getBoundingClientRect();
      const clamp = (v: number) => Math.max(-1, Math.min(1, v));
      target.current.x = clamp((e.clientX - (r.left + r.width / 2)) / (r.width * 0.6));
      target.current.y = clamp((e.clientY - (r.top + r.height / 2)) / (r.height * 0.9));
      kick();
    };
    const onLeave = () => {
      Object.assign(target.current, REST);
      kick();
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      cancelAnimationFrame(frame.current);
    };
  }, [kick]);

  useEffect(() => {
    target.current.flip = flipped ? 180 : 0;
    kick();
  }, [flipped, kick]);

  const flip = () => setFlipped((f) => !f);

  return (
    <div ref={stage} className="hb-card-stage relative flex w-full flex-col items-center py-6 [perspective:1100px]">
      {/* ambient glow behind the card */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-64 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(232,195,90,0.18),transparent)] blur-2xl" />

      <div className="hb-card-float relative w-[340px] 2xl:w-[400px]">
        {/* floor shadows: wide ambient + tight contact, both move away from the light */}
        <div className="hb-card-shadow pointer-events-none absolute inset-x-0 -bottom-16 h-16">
          <div ref={ambient} className="absolute inset-x-2 inset-y-0 rounded-[50%] bg-black/60 blur-[28px]" />
          <div ref={contact} className="absolute inset-x-14 top-5 h-5 rounded-[50%] bg-black/80 blur-md" />
        </div>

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
          style={{ "--lx": "62%", "--ly": "40%", "--lb": "38%", "--la": "140deg", "--lk": "0.7" } as React.CSSProperties}
        >
          {/* metal edge: stacked layers give real thickness */}
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="absolute inset-0 rounded-[18px]"
              style={{
                transform: `translateZ(${-i * 1.2}px)`,
                background: EDGE[finish](i),
              }}
            />
          ))}

          {/* FRONT */}
          <div className="absolute inset-0 overflow-hidden rounded-[18px] [backface-visibility:hidden]">
            <Surface light="var(--lx)" />

            <div className="relative flex h-full flex-col justify-between p-6">
              <div className="flex items-start justify-between">
                <HighbreedMark size="sm" className="h-9 w-9 rounded-lg shadow-[0_2px_6px_rgba(0,0,0,0.35)]" />
                <svg viewBox="0 0 24 24" className="h-6 w-6 text-[#E8C35A] drop-shadow-[0_1px_1px_rgba(0,0,0,0.5)]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
                  <path d="M8.5 7.5a6 6 0 0 1 0 9M12 5a9.5 9.5 0 0 1 0 14M5 10a2.5 2.5 0 0 1 0 4" />
                </svg>
              </div>

              {/* EMV-style chip */}
              <svg viewBox="0 0 44 32" className="h-8 w-11 drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]" aria-hidden="true">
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
                  <p className="bg-[linear-gradient(180deg,#fbe8a6_0%,#e2b94a_50%,#b8901f_100%)] bg-clip-text font-display text-xl tracking-wide text-transparent [filter:drop-shadow(0_1px_0_rgba(0,0,0,0.45))]">
                    HIGHBREED
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] tracking-[0.25em] text-white/60 [text-shadow:0_1px_0_rgba(0,0,0,0.5)]">HB 000 128</p>
                </div>
                <p className="text-[10px] font-medium text-[#E8C35A]/90">Tap or scan</p>
              </div>
            </div>
          </div>

          {/* BACK */}
          <div className="absolute inset-0 overflow-hidden rounded-[18px] [backface-visibility:hidden] [transform:rotateY(180deg)_translateZ(6.5px)]">
            <Surface light="var(--lb)" />
            <div className="absolute inset-x-0 top-5 h-9 bg-[linear-gradient(180deg,#111_0%,#000_50%,#1a1a1a_100%)] shadow-[0_1px_0_rgba(255,255,255,0.12)]" />
            <div className="relative flex h-full items-end gap-5 px-6 pb-5">
              <div className="grid h-[52%] shrink-0 aspect-square place-items-center rounded-lg bg-white p-1.5 shadow-[0_2px_8px_rgba(0,0,0,0.4)]">
                {qr ? <div className="h-full w-full [&_svg]:h-full [&_svg]:w-full" dangerouslySetInnerHTML={{ __html: qr }} /> : null}
              </div>
              <div className="min-w-0 pb-1 text-white">
                <p className="font-display text-lg leading-tight [text-shadow:0_1px_0_rgba(0,0,0,0.5)]">Scan or tap</p>
                <p className="mt-1 text-xs leading-relaxed text-white/70">Opens the owner&apos;s page on any phone. No app needed.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** The earlier green card face: soft gradient, light brushing, rings, one soft light spot. */
function ClassicSurface({ light }: { light: string }) {
  return (
    <>
      <div className="absolute inset-0 bg-[linear-gradient(140deg,#125240_0%,#0a3a2c_38%,#062a20_70%,#0b3d2f_100%)]" />
      <div className="absolute inset-0 opacity-[0.18] mix-blend-overlay [background:repeating-linear-gradient(100deg,rgba(255,255,255,0.35)_0px,rgba(255,255,255,0)_1px,rgba(0,0,0,0.25)_2px,rgba(255,255,255,0)_3px)]" />
      <svg className="absolute -right-10 -top-10 h-56 w-56 text-white/[0.04]" viewBox="0 0 100 100" aria-hidden="true">
        {[18, 30, 42, 54].map((r) => (
          <circle key={r} cx="50" cy="50" r={r} fill="none" stroke="currentColor" strokeWidth="1.2" />
        ))}
      </svg>
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: `radial-gradient(circle at ${light} var(--ly), rgba(255,255,255,0.22), rgba(255,255,255,0.05) 18%, transparent 34%)` }}
      />
      <div className="absolute inset-0 rounded-[18px] shadow-[inset_0_1px_0_rgba(255,255,255,0.35),inset_0_-1px_0_rgba(0,0,0,0.4)]" />
      <div className="absolute inset-[7px] rounded-[12px] ring-1 ring-[#E8C35A]/25" />
    </>
  );
}

/** Anodized brushed-metal face. `light` is the CSS var holding the light's x position. */
function MetalSurface({ light }: { light: string }) {
  const at = `${light} var(--ly)`;
  return (
    <>
      {/* anodized green base with broad metal falloff */}
      <div className="absolute inset-0 bg-[linear-gradient(135deg,#2a6b57_0%,#0f4334_30%,#1b5a47_52%,#0a3327_75%,#1f604c_100%)]" />
      {/* fine brushed grain */}
      <div className="absolute inset-0 opacity-50 mix-blend-overlay [background:repeating-linear-gradient(0deg,rgba(255,255,255,0.22)_0px,rgba(255,255,255,0)_1px,rgba(0,0,0,0.22)_2px,rgba(255,255,255,0)_3px),repeating-linear-gradient(0deg,rgba(255,255,255,0.08)_0px,rgba(0,0,0,0.1)_7px,rgba(255,255,255,0.06)_13px)]" />
      {/* anisotropic sheen: a band of light stretched along the brush direction */}
      <div
        className="pointer-events-none absolute inset-0 mix-blend-soft-light"
        style={{
          background: `radial-gradient(160% 22% at ${at}, rgba(255,255,255,0.9), rgba(255,255,255,0.15) 45%, transparent 70%)`,
          opacity: "var(--lk)",
        }}
      />
      {/* angular metal reflections that turn with the light */}
      <div
        className="pointer-events-none absolute inset-0 opacity-40 mix-blend-overlay"
        style={{
          background: `conic-gradient(from var(--la) at ${at}, rgba(255,255,255,0.5), rgba(0,0,0,0.35) 60deg, rgba(255,255,255,0.35) 130deg, rgba(0,0,0,0.3) 200deg, rgba(255,255,255,0.45) 280deg, rgba(255,255,255,0.5))`,
        }}
      />
      {/* specular hotspot */}
      <div
        className="pointer-events-none absolute inset-0 mix-blend-screen"
        style={{ background: `radial-gradient(circle at ${at}, rgba(255,250,235,0.32), rgba(255,250,235,0.06) 22%, transparent 40%)` }}
      />
      {/* bevel: bright rim on top, dark rim below, thin gold inlay */}
      <div className="absolute inset-0 rounded-[18px] shadow-[inset_0_1px_0_rgba(255,255,255,0.5),inset_1px_0_0_rgba(255,255,255,0.18),inset_0_-1px_0_rgba(0,0,0,0.5),inset_0_0_24px_rgba(0,0,0,0.35)]" />
      <div className="absolute inset-[7px] rounded-[12px] ring-1 ring-[#E8C35A]/30" />
    </>
  );
}
