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

  // Jump to the middle of a step's slice of the track.
  const go = (i: number) => {
    const el = track.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const span = el.offsetHeight - window.innerHeight;
    window.scrollTo({ top: top + span * ((i + 0.5) / STEPS.length), behavior: "smooth" });
  };

  return (
    <section id="how" ref={track} className="relative z-10 h-[400svh] scroll-mt-16 bg-white" style={{ ["--sp" as string]: 0 }}>
      <div className="sticky top-0 flex h-svh flex-col overflow-hidden">
        <div className="mx-auto grid w-full max-w-[1400px] flex-1 grid-rows-[auto_1fr_auto] gap-5 px-4 pb-6 pt-20 sm:px-8 lg:grid-cols-[0.9fr_1.1fr] lg:grid-rows-[auto_1fr] lg:gap-x-16 lg:pb-12 lg:pt-24">
          <h2 className="font-display text-4xl leading-[0.95] tracking-tight sm:text-6xl lg:col-span-2">
            From card to <em className="text-hb-goldDeep">customer.</em>
          </h2>

          {/* Stage: one visual per step */}
          <div
            onPointerMove={(e) => {
              if (e.pointerType !== "mouse") return;
              const r = e.currentTarget.getBoundingClientRect();
              e.currentTarget.style.setProperty("--tx", ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
              e.currentTarget.style.setProperty("--ty", ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
            }}
            onPointerLeave={(e) => { e.currentTarget.style.setProperty("--tx", "0"); e.currentTarget.style.setProperty("--ty", "0"); }}
            className="hb-stage relative min-h-0 overflow-hidden rounded-[2rem] bg-[radial-gradient(120%_90%_at_70%_20%,#0B5C45_0%,#06261D_70%)] lg:col-start-2 lg:row-start-2">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                data-on={i === step}
                aria-hidden={i !== step}
                className="hb-stage-layer absolute inset-0 grid place-items-center p-6 opacity-0 transition-[opacity,transform] duration-700 ease-out [transform:translateX(40px)] data-[on=true]:opacity-100 data-[on=true]:[transform:none] motion-reduce:transition-none"
              >
                {i === 0 && <OrderPanel />}
                {i === 1 && <EditorPanel />}
                {i === 2 && <div className="h-[340px] text-hb-ink sm:h-[470px]">
            <div data-demo className="relative mx-auto h-[470px] w-[390px] origin-top scale-[0.72] sm:scale-100" aria-label="Animation: a HighCard tapped on a phone opens a profile and saves the contact" role="img">
              <div className="absolute right-0 top-0 h-[460px] w-[230px] overflow-hidden rounded-[2.4rem] border-[7px] border-hb-ink bg-hb-fog shadow-[0_40px_80px_-40px_rgba(6,38,29,0.55)]">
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
                <div data-demo-toast style={{ opacity: 0 }} className="absolute inset-x-3 top-8 z-20 rounded-xl bg-hb-ink px-3 py-2 text-center text-xs font-semibold text-white">
                  Contact saved ✓
                </div>
                <div data-demo-sheet style={{ transform: "translateY(100%)" }} className="absolute inset-x-0 bottom-0 top-10 rounded-t-3xl bg-white px-4 pt-5 shadow-[0_-8px_30px_rgba(0,0,0,0.08)]">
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
                className="absolute left-0 top-[230px] z-30 h-[92px] w-[146px] rounded-xl bg-[linear-gradient(135deg,#04241C,#0A4A38_55%,#06261D)] p-2.5 shadow-xl ring-1 ring-hb-gold/50"
                style={{ transform: "rotate(-12deg)" }}
              >
                <span className="block font-display text-[9px] tracking-[0.3em] text-hb-goldSoft">HIGHBREED</span>
                <span className="mt-3 block h-5 w-7 rounded bg-[linear-gradient(135deg,#F3D67A,#C99A1E)]" />
              </div>
            </div>
                </div>}
                {i === 3 && <LeadsPanel />}
              </div>
            ))}
            <div className="absolute inset-x-0 bottom-5 z-10 flex justify-center gap-2">
              {STEPS.map((x, i) => (
                <button key={x.title} type="button" onClick={() => go(i)} aria-label={`Show step ${i + 1}: ${x.title}`}
                  className={`h-1.5 rounded-full transition-all duration-500 ${i === step ? "w-8 bg-hb-goldSoft" : "w-1.5 bg-white/35 hover:bg-white/70"}`} />
              ))}
            </div>
          </div>

          {/* Steps: a rail with every step, the current one open */}
          <ol className="relative self-center lg:col-start-1 lg:row-start-2" aria-live="polite">
            <span aria-hidden className="absolute bottom-2 left-[7px] top-2 w-px bg-hb-ink/10" />
            <span aria-hidden className="absolute left-[7px] top-2 h-[calc(100%-1rem)] w-px origin-top bg-hb-forest [transform:scaleY(var(--sp))]" />
            {STEPS.map((st, i) => (
              <li key={st.title} data-on={i === step} className={`group relative pl-9 ${i === step ? "" : "max-lg:hidden"} lg:py-3`}>
                <span className="absolute left-0 top-[0.55rem] h-[15px] w-[15px] rounded-full border-2 border-hb-ink/20 bg-white transition-colors duration-500 group-data-[on=true]:border-hb-forest group-data-[on=true]:bg-hb-forest lg:top-[1.3rem]" />
                <button type="button" onClick={() => go(i)} className="hb-focus text-left font-display text-2xl text-hb-ink/30 transition-colors duration-500 hover:text-hb-ink/60 group-data-[on=true]:text-hb-ink sm:text-4xl">{st.title}</button>
                <div className="grid grid-rows-[0fr] transition-[grid-template-rows] duration-500 group-data-[on=true]:grid-rows-[1fr]">
                  <p className="overflow-hidden text-stone-600 sm:text-lg"><span className="block max-w-md pt-2">{st.body}</span></p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

function Panel({ children }: { children: React.ReactNode }) {
  return (
    <div className="w-full max-w-[400px] rounded-3xl bg-white p-5 text-hb-ink shadow-[0_30px_60px_-25px_rgba(0,0,0,0.6)] max-sm:scale-[0.82]">
      {children}
    </div>
  );
}

function OrderPanel() {
  const rows = [["Finish", "Forest green, gold edge"], ["Name on card", "Your Name"], ["Delivery", "3 to 5 days"]];
  return (
    <Panel>
      <div className="mx-auto h-[150px] w-[240px] -rotate-3 rounded-2xl bg-[linear-gradient(135deg,#04241C,#0A4A38_55%,#06261D)] p-4 text-white shadow-lg ring-1 ring-hb-gold/50">
        <span className="block font-display text-xs tracking-[0.3em] text-hb-goldSoft">HIGHBREED</span>
        <span className="mt-5 block h-7 w-10 rounded bg-[linear-gradient(135deg,#F3D67A,#C99A1E)]" />
        <span className="mt-4 block text-sm font-semibold">Your Name</span>
      </div>
      <dl className="mt-5 divide-y divide-hb-ink/10 text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between py-2"><dt className="text-stone-500">{k}</dt><dd className="font-medium">{v}</dd></div>
        ))}
      </dl>
      <p className="mt-3 rounded-xl bg-hb-fog px-3 py-2 text-sm text-hb-forest">On its way to you</p>
    </Panel>
  );
}

function EditorPanel() {
  const fields = [["Name", "Your Name"], ["Role", "Founder, Your Company"], ["WhatsApp", "+91 98xxx xxxxx"], ["Website", "yourcompany.in"]];
  return (
    <Panel>
      <div className="flex items-center gap-3">
        <span className="grid h-12 w-12 place-items-center rounded-full bg-hb-forest font-display text-lg text-white">YN</span>
        <span className="text-sm text-stone-500">highfis.com/you</span>
      </div>
      <div className="mt-4 space-y-2.5">
        {fields.map(([k, v]) => (
          <label key={k} className="block">
            <span className="text-xs text-stone-500">{k}</span>
            <span className="mt-1 block rounded-xl bg-hb-fog px-3 py-2 text-sm ring-1 ring-hb-sand">{v}</span>
          </label>
        ))}
      </div>
      <span className="mt-4 block rounded-full bg-hb-ink py-2.5 text-center text-sm font-semibold text-white">Publish</span>
    </Panel>
  );
}

function LeadsPanel() {
  const leads = [["Ananya R.", "Saved your contact", "2m"], ["Karan Mehta", "Sent a WhatsApp", "18m"], ["Dr. Iyer", "Called you", "1h"], ["Sara Thomas", "Opened your page", "3h"]];
  return (
    <Panel>
      <p className="flex items-baseline justify-between"><span className="font-display text-2xl">Leads</span><span className="text-sm text-hb-forest">+12 this week</span></p>
      <ul className="mt-3 divide-y divide-hb-ink/10 text-sm">
        {leads.map(([who, what, when]) => (
          <li key={who} className="flex items-center gap-3 py-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-hb-fog font-semibold ring-1 ring-hb-sand">{who[0]}</span>
            <span className="flex-1 font-medium">{who}<span className="block text-xs font-normal text-stone-500">{what}</span></span>
            <span className="text-xs text-stone-400">{when}</span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
