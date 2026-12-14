"use client";

import { useEffect, useRef, useState } from "react";

const STEPS = [
  { title: "Order", body: "Pick your finish. We print, encode and ship the card to your door." },
  { title: "Build your page", body: "Add your photo, links, WhatsApp and services. Change it any time." },
  { title: "Tap", body: "Hold the card near any phone. Your page opens and your contact is saved. No app." },
  { title: "Follow up", body: "Everyone who taps lands in your dashboard, ready for a call or a message." },
];

/**
 * "How it works": a pinned scroll story. Each step owns a slice of the track; the
 * left side shows the step (outlined number, title, progress), the right side swaps panels.
 */
export function HowItWorks() {
  const track = useRef<HTMLElement>(null);
  const [step, setStep] = useState(0);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    let raf = 0;
    const read = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const span = r.height - window.innerHeight;
      const p = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
      el.style.setProperty("--sp", p.toFixed(4));
      setStep(Math.min(STEPS.length - 1, Math.floor(p * STEPS.length)));
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(read); };
    read();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const st = STEPS[step];
  const n = String(step + 1).padStart(2, "0");

  return (
    <section id="how" ref={track} className="relative z-10 h-[400svh] scroll-mt-16 bg-hb-deep text-white" style={{ ["--sp" as string]: 0 }}>
      <div className="sticky top-0 flex h-svh flex-col overflow-hidden">
        {/* Ghost word behind everything */}
        <p aria-hidden className="hb-ghost pointer-events-none absolute -left-2 top-16 select-none whitespace-nowrap font-display text-[22vw] leading-none lg:top-6 lg:text-[15vw]">
          How it works
        </p>

        <div className="relative mx-auto grid w-full max-w-[1400px] flex-1 grid-rows-[auto_1fr_auto] gap-4 px-4 pb-8 pt-20 sm:px-8 lg:grid-cols-[1fr_1.1fr] lg:grid-rows-[auto_1fr] lg:gap-x-16 lg:pb-14 lg:pt-24">
          <div className="flex items-baseline justify-between lg:col-span-2">
            <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-white/50">How it works</p>
            <h2 className="font-display text-3xl tracking-tight sm:text-5xl lg:text-6xl">
              Card to <em className="text-hb-goldSoft">customer.</em>
            </h2>
          </div>

          {/* Visual panels */}
          <div className="relative min-h-0 lg:order-2 lg:row-start-2 lg:col-start-2">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                data-on={i === step}
                aria-hidden={i !== step}
                className="absolute inset-0 grid place-items-center opacity-0 transition-[opacity,transform] duration-700 ease-out [transform:translateY(24px)_scale(.97)] data-[on=true]:opacity-100 data-[on=true]:[transform:none] motion-reduce:transition-none"
              >
                {i === 0 && <OrderPanel />}
                {i === 1 && <EditorPanel />}
                {i === 2 && <div className="h-[350px] text-hb-ink sm:h-[470px]">
            <div data-demo className="relative mx-auto h-[470px] w-[300px] origin-top scale-[0.72] sm:scale-100" aria-label="Animation: a HighCard tapped on a phone opens a profile and saves the contact" role="img">
              <div className="absolute left-1/2 top-0 h-[460px] w-[230px] -translate-x-1/2 overflow-hidden rounded-[2.4rem] border-[7px] border-hb-ink bg-hb-fog shadow-[0_40px_80px_-40px_rgba(6,38,29,0.55)]">
                <div className="mx-auto mt-2 h-4 w-20 rounded-full bg-hb-ink" />
                <div className="absolute inset-x-0 top-14 grid place-items-center">
                  {[0, 1, 2].map((i) => (
                    <span key={i} data-demo-ring className="absolute h-24 w-24 rounded-full border-2 border-hb-forest/50" />
                  ))}
                </div>
                <div className="absolute inset-x-0 top-44 text-center">
                  <p className="font-display text-5xl leading-none text-hb-ink">9:41</p>
                  <p className="mt-1 text-[11px] text-stone-500">Monday, 15 December</p>
                </div>
                <p className="absolute inset-x-0 bottom-8 text-center text-[11px] text-stone-400">Hold a HighCard near the top</p>
                <div data-demo-toast className="absolute inset-x-3 top-8 z-20 rounded-xl bg-hb-ink px-3 py-2 text-center text-xs font-semibold text-white">
                  Contact saved ✓
                </div>
                <div data-demo-sheet className="absolute inset-x-0 bottom-0 top-10 rounded-t-3xl bg-white px-4 pt-5 shadow-[0_-8px_30px_rgba(0,0,0,0.08)]">
                  <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-hb-forest font-display text-xl text-white">YN</div>
                  <p className="mt-3 text-center font-semibold">Your Name</p>
                  <p className="text-center text-xs text-stone-500">Founder · Your Company</p>
                  <div className="mt-4 grid grid-cols-2 gap-2 text-xs font-semibold">
                    <span className="rounded-lg bg-hb-fog py-2 text-center ring-1 ring-hb-sand">Call</span>
                    <span className="rounded-lg bg-hb-fog py-2 text-center ring-1 ring-hb-sand">WhatsApp</span>
                  </div>
                  <span data-demo-save className="mt-2 block rounded-lg bg-hb-forest py-2.5 text-center text-xs font-semibold text-white">Save contact</span>
                  <div className="mt-4 space-y-2">
                    <span className="block h-2 w-4/5 rounded bg-hb-sand/70" />
                    <span className="block h-2 w-3/5 rounded bg-hb-sand/70" />
                    <span className="block h-16 rounded-lg bg-hb-sand/40" />
                  </div>
                </div>
              </div>
              <div
                data-demo-card
                className="absolute left-1/2 top-6 z-30 h-[92px] w-[146px] rounded-xl bg-[linear-gradient(135deg,#04241C,#0A4A38_55%,#06261D)] p-2.5 shadow-xl ring-1 ring-hb-gold/50"
                style={{ transform: "translateX(-62%) rotate(-14deg)" }}
              >
                <span className="block font-display text-[9px] tracking-[0.3em] text-hb-goldSoft">HIGHBREED</span>
                <span className="mt-3 block h-5 w-7 rounded bg-[linear-gradient(135deg,#F3D67A,#C99A1E)]" />
              </div>
            </div>
                </div>}
                {i === 3 && <LeadsPanel />}
              </div>
            ))}
          </div>

          {/* Step text */}
          <div className="lg:row-start-2 lg:col-start-1 lg:self-center" aria-live="polite">
            <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-white/50">
              Step <span className="text-hb-goldSoft">{n}</span> / 0{STEPS.length}
            </p>
            <div key={step} className="hb-step-in">
              <p aria-hidden className="hb-outline mt-2 font-display text-[4.5rem] leading-none sm:text-[8rem] lg:text-[11rem]">{n}</p>
              <h3 className="font-display text-3xl sm:text-5xl">{st.title}</h3>
              <p className="mt-3 max-w-md text-base text-white/65 sm:text-lg">{st.body}</p>
            </div>
            <div className="mt-6 h-px max-w-md bg-white/15">
              <div className="h-px origin-left bg-hb-goldSoft [transform:scaleX(var(--sp))]" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Window({ name, tag, children }: { name: string; tag: string; children: React.ReactNode }) {
  return (
    <div className="w-full max-w-[460px] overflow-hidden rounded-xl max-sm:scale-[0.8] [@media(max-height:760px)]:scale-[0.8] border border-white/10 bg-[#0b1f19] shadow-[0_40px_80px_-30px_rgba(0,0,0,0.7)]">
      <div className="flex items-center gap-1.5 border-b border-white/10 px-4 py-2.5 font-mono text-[11px] text-white/50">
        <span className="h-2 w-2 rounded-full bg-white/20" />
        <span className="h-2 w-2 rounded-full bg-white/20" />
        <span className="h-2 w-2 rounded-full bg-white/20" />
        <span className="ml-2">{name}</span>
        <span className="ml-auto text-hb-goldSoft/80">{tag}</span>
      </div>
      <div className="p-4 sm:p-5">{children}</div>
    </div>
  );
}

function OrderPanel() {
  const rows = [["Finish", "Forest green, gold edge"], ["Name on card", "Your Name"], ["Delivery", "3 to 5 days"]];
  return (
    <Window name="order #HB-1042" tag="shipped">
      <div className="mx-auto h-[150px] w-[240px] rounded-2xl bg-[linear-gradient(135deg,#04241C,#0A4A38_55%,#06261D)] p-4 ring-1 ring-hb-gold/50">
        <span className="block font-display text-xs tracking-[0.3em] text-hb-goldSoft">HIGHBREED</span>
        <span className="mt-5 block h-7 w-10 rounded bg-[linear-gradient(135deg,#F3D67A,#C99A1E)]" />
        <span className="mt-4 block text-sm font-semibold">Your Name</span>
      </div>
      <dl className="mt-5 divide-y divide-white/10 text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between py-2"><dt className="text-white/50">{k}</dt><dd>{v}</dd></div>
        ))}
      </dl>
    </Window>
  );
}

function EditorPanel() {
  const fields = [["Name", "Your Name"], ["Role", "Founder, Your Company"], ["WhatsApp", "+91 98xxx xxxxx"], ["Website", "yourcompany.in"]];
  return (
    <Window name="highfis.com/you" tag="live">
      <div className="flex items-center gap-3">
        <span className="grid h-12 w-12 place-items-center rounded-full bg-hb-forest font-display text-lg">YN</span>
        <span className="text-sm text-white/60">Photo · tap to change</span>
      </div>
      <div className="mt-4 space-y-2.5">
        {fields.map(([k, v]) => (
          <label key={k} className="block">
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/40">{k}</span>
            <span className="mt-1 block rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm">{v}</span>
          </label>
        ))}
      </div>
      <span className="mt-4 block rounded-lg bg-hb-goldSoft py-2.5 text-center text-sm font-semibold text-hb-ink">Save changes</span>
    </Window>
  );
}

function LeadsPanel() {
  const leads = [["Ananya R.", "Saved contact", "2m"], ["Karan Mehta", "WhatsApp", "18m"], ["Dr. Iyer", "Called", "1h"], ["Sara Thomas", "Opened page", "3h"]];
  return (
    <Window name="dashboard / leads" tag="+12 this week">
      <ul className="divide-y divide-white/10 text-sm">
        {leads.map(([who, what, when]) => (
          <li key={who} className="flex items-center gap-3 py-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-white/10 text-xs">{who[0]}</span>
            <span className="flex-1">{who}<span className="block text-xs text-white/45">{what}</span></span>
            <span className="font-mono text-xs text-white/40">{when}</span>
          </li>
        ))}
      </ul>
    </Window>
  );
}
