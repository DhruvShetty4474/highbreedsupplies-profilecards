import Link from "next/link";
import { HighbreedMark } from "@/components/brand/logo";
import { publicFontClass } from "@/components/brand/public-fonts";
import { PlanShowcase } from "@/components/plans/plan-showcase";
import type { PlanPrices } from "@/components/plans/plan-cards";
import { Cta } from "@/components/product/cta";
import { CardModel } from "@/components/product/card-model";
import { ProductMotion } from "@/components/product/product-motion";

const WHO = ["Tap to share", "Saved to contacts", "WhatsApp in one tap", "Leads to your dashboard", "QR on the back", "Edit any time", "iPhone & Android", "No app needed"];

const FEATURES = [
  { title: "Saved in one tap", body: "Their phone gets your name, number, email and photo as a contact. No typing, no typos." },
  { title: "Leads come back to you", body: "Visitors leave their name and number on your page. Every lead lands in your dashboard." },
  { title: "Call. WhatsApp. Done.", body: "Big buttons for call, WhatsApp, email and every social link you add." },
  { title: "QR for every other phone", body: "No NFC? They scan the back of the card and land on the same page." },
  { title: "Edit it, it's live", body: "New number, new role, new work. Save and it's updated. The card never needs reprinting." },
  { title: "Know what works", body: "Views, shares and saved contacts, counted for you." },
];

const STEPS = [
  { title: "Tap", body: "Hold it near their phone." },
  { title: "Your page opens", body: "No app needed." },
  { title: "Saved both ways", body: "Your contact in theirs, theirs in yours." },
];

/** The public landing page (served at / and /product). */
export function ProductLanding({ prices, trialDays, referralReward }: { prices: PlanPrices; trialDays: number; referralReward: number }) {
  return (
    <ProductMotion>
      <div className={`${publicFontClass} hb-grain min-h-dvh bg-hb-fog text-hb-ink`}>
        {/* Nav */}
        <header className="fixed inset-x-0 top-0 z-50 border-b border-hb-ink/5 bg-hb-fog/80 backdrop-blur-md">
          <nav className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-4 px-4 sm:px-8">
            <Link href="/" className="hb-focus flex items-center gap-2.5 rounded-lg" aria-label="HIGHBREED home">
              <HighbreedMark size="sm" className="h-9 w-9 rounded-xl" />
              <span className="font-display text-lg tracking-tight">Highbreed</span>
            </Link>
            <div className="hidden items-center gap-1 text-sm md:flex">
              {[["#how", "How it works"], ["#features", "Features"], ["#plans", "Plans"]].map(([h, l]) => (
                <a key={h} href={h} className="rounded-full px-4 py-1.5 text-stone-600 transition-colors hover:bg-hb-fog hover:text-hb-ink">{l}</a>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <Link href="/login" className="hb-focus rounded-full px-3 py-2 text-sm font-medium hover:bg-white/70">Sign in</Link>
              <Cta href="/register" size="sm">Start free</Cta>
            </div>
          </nav>
        </header>

        <main>
          {/* Pinned hero: the card glides in, then turns over to its QR side */}
          <section id="hero-track" className="hb-hero relative h-[260vh]">
            <div className="sticky top-0 h-svh overflow-hidden">
              <CardModel trackId="hero-track" className="absolute inset-0" />

              <div className="hb-hero-a pointer-events-none absolute inset-0 mx-auto flex max-w-[1400px] flex-col justify-end px-4 pb-10 sm:px-8 lg:justify-center lg:pb-0">
                <div className="pointer-events-auto max-w-[40rem] lg:max-w-[46%]">
                  <h1 data-split className="mt-4 font-display text-[2.7rem] leading-[0.98] tracking-[-0.02em] sm:text-6xl lg:text-[min(5.4rem,11vh,6.2vw)]">
                    Tap once. Your number is saved.
                  </h1>
                  <p data-hero-fade className="mt-6 max-w-md text-base leading-relaxed text-stone-600 sm:text-lg">
                    One tap shares your page and saves your contact.
                  </p>
                  <div data-hero-fade className="mt-8 flex flex-wrap gap-3">
                    <Cta href="/register" variant="green">{`Start ${trialDays}-day free trial`}</Cta>
                    <Cta href="#plans" variant="outline" icon={false}>See plans</Cta>
                  </div>
                </div>
              </div>

              <div className="hb-hero-b pointer-events-none absolute inset-x-0 bottom-0 mx-auto max-w-[1400px] px-4 pb-12 text-center sm:px-8">
                <p className="mx-auto mt-3 max-w-2xl font-display text-3xl leading-tight sm:text-5xl">
                  No NFC? <em className="text-hb-goldDeep">Scan the back.</em>
                </p>
              </div>
            </div>
          </section>

          {/* Who it's for */}
          <section
            aria-label="What HighCard does"
            className="hb-marquee-wrap relative overflow-hidden bg-hb-deep py-5 text-hb-fog [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)] sm:py-7"
          >
            <div className="hb-marquee flex w-max">
              {[0, 1].map((k) => (
                <ul key={k} aria-hidden={k === 1} className="flex shrink-0 items-center">
                  {WHO.map((w) => (
                    <li key={w} className="flex items-center gap-8 pr-8 font-display text-2xl tracking-tight sm:gap-12 sm:pr-12 sm:text-4xl">
                      {w}
                      <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-hb-goldSoft/80" />
                    </li>
                  ))}
                </ul>
              ))}
            </div>
          </section>

          {/* How it works */}
          <section id="how" data-curtain className="relative z-10 scroll-mt-16 overflow-hidden bg-white">
            <div className="mx-auto grid max-w-[1400px] items-center gap-14 px-4 py-20 sm:px-8 lg:grid-cols-2 lg:py-32">
              <div data-reveal>
                <h2 data-reveal-item className="mt-4 font-display text-5xl leading-[0.95] tracking-tight sm:text-7xl">Three seconds.</h2>
                <ol className="mt-12 divide-y divide-hb-ink/10 border-y border-hb-ink/10">
                  {STEPS.map((st, i) => (
                    <li
                      key={st.title}
                      data-reveal-item
                      data-step={i}
                      data-active={i === 0}
                      className="grid grid-cols-[3.5rem_1fr] gap-4 py-6 opacity-35 transition-opacity duration-500 data-[active=true]:opacity-100 motion-reduce:opacity-100"
                    >
                      <span className="font-display text-2xl italic text-hb-goldDeep">0{i + 1}</span>
                      <span>
                        <span className="block font-display text-2xl">{st.title}</span>
                        <span className="mt-1 block text-stone-600">{st.body}</span>
                      </span>
                    </li>
                  ))}
                </ol>
              </div>

              <div data-demo className="relative mx-auto h-[470px] w-full max-w-[360px]" aria-label="Animation: a HighCard tapped on a phone opens a profile and saves the contact" role="img">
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
            </div>
          </section>

          {/* Features: big rows */}
          <section id="features" className="scroll-mt-16">
            <div className="mx-auto max-w-[1400px] px-4 py-20 sm:px-8 lg:py-32">
              <div data-reveal className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
                <div>
                  <h2 data-reveal-item className="mt-4 max-w-3xl font-display text-5xl leading-[0.95] tracking-tight sm:text-7xl">
                    What paper <em className="text-hb-goldDeep">can&apos;t</em> do.
                  </h2>
                </div>
              </div>
              <ul data-reveal className="mt-14 border-t border-hb-ink/15">
                {FEATURES.map((f, i) => (
                  <li
                    key={f.title}
                    data-reveal-item
                    className="group grid gap-2 border-b border-hb-ink/15 py-7 transition-colors duration-500 md:grid-cols-[6rem_minmax(0,1fr)_minmax(0,26rem)] md:items-baseline md:gap-8 md:px-4 md:hover:bg-hb-ink md:hover:text-hb-fog"
                  >
                    <span className="font-display text-lg italic text-hb-goldDeep md:group-hover:text-hb-goldSoft">0{i + 1}</span>
                    <h3 className="font-display text-3xl tracking-tight transition-transform duration-500 sm:text-4xl md:group-hover:translate-x-3">{f.title}</h3>
                    <p className="text-stone-600 transition-colors duration-500 md:group-hover:text-hb-fog/70">{f.body}</p>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* Referral */}
          {referralReward > 0 ? (
            <section data-curtain className="relative z-10 overflow-hidden bg-hb-deep text-hb-fog">
              <div data-reveal className="mx-auto grid max-w-[1400px] gap-8 px-4 py-20 sm:px-8 lg:grid-cols-[1fr_auto] lg:items-end lg:py-28">
                <div data-reveal-item>
                  <h2 className="mt-4 max-w-4xl font-display text-5xl leading-[0.95] tracking-tight sm:text-7xl">
                    Bring a friend. Take <em className="text-hb-goldSoft">₹{referralReward.toLocaleString("en-IN")}</em> off your renewal.
                  </h2>
                  <p className="mt-6 max-w-lg text-hb-fog/70">Share your link. When they pay, you earn credit.</p>
                </div>
                <div data-reveal-item className="justify-self-start"><Cta href="/register" variant="gold" size="lg">Get your link</Cta></div>
              </div>
            </section>
          ) : null}

          {/* Plans */}
          <section id="plans" className="scroll-mt-16">
            <div className="mx-auto max-w-[1400px] px-4 py-20 sm:px-8 lg:py-32">
              <div data-reveal className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
                <div>
                  <h2 data-reveal-item className="mt-4 font-display text-5xl leading-[0.95] tracking-tight sm:text-7xl">Start free.</h2>
                </div>
                <p data-reveal-item className="max-w-sm text-stone-600">Prices include GST.</p>
              </div>
              <div data-reveal>
                <div className="mt-14"><PlanShowcase prices={prices} /></div>
              </div>
            </div>
          </section>
        </main>

        {/* Footer with oversized wordmark */}
        <footer className="overflow-hidden bg-hb-ink text-hb-fog">
          <div className="mx-auto max-w-[1400px] px-4 pt-20 sm:px-8">
            <div className="flex flex-col justify-between gap-10 md:flex-row md:items-end">
              <h2 className="max-w-2xl font-display text-4xl leading-tight tracking-tight sm:text-6xl">Your next introduction takes one tap.</h2>
              <div className="self-start"><Cta href="/register" variant="light" size="lg">Start free</Cta></div>
            </div>
            <nav className="mt-16 flex flex-wrap gap-x-6 gap-y-2 border-t border-hb-fog/15 pt-6 text-sm text-hb-fog/60 [&_a:hover]:text-hb-fog">
              <Link href="/privacy">Privacy</Link>
              <Link href="/terms">Terms</Link>
              <Link href="/refund">Refunds</Link>
              <Link href="/contact">Contact</Link>
              <Link href="/login">Sign in</Link>
              <span className="ml-auto">© {new Date().getFullYear()} HIGHBREED Supplies</span>
            </nav>
          </div>
          <p aria-hidden className="mt-6 select-none text-center font-display text-[21vw] leading-[0.78] tracking-[-0.05em] text-hb-fog/[0.08]">
            Highbreed
          </p>
        </footer>
      </div>
    </ProductMotion>
  );
}
