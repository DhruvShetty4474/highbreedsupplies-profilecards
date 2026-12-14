import { BarChart3, Inbox, MessageCircle, PenLine, QrCode, UserRoundPlus } from "lucide-react";
import Link from "next/link";
import { HighbreedWordmark } from "@/components/brand/logo";
import { PlanCards, planPricesFrom } from "@/components/plans/plan-cards";
import { CardModel } from "@/components/product/card-model";
import { ProductMotion } from "@/components/product/product-motion";
import { getDb } from "@/db";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "HighCard: NFC business card and live profile",
  description:
    "Tap your HighCard on any phone to open your page and save your contact. Leads, WhatsApp, QR and live edits. Start with a free trial.",
};

const FEATURES = [
  { icon: UserRoundPlus, title: "Your contact, saved in one tap", body: "Their phone gets your name, number, email and photo as a contact card. No typing, no typos." },
  { icon: Inbox, title: "Their details come back to you", body: "Visitors can leave their name and number on your page. You see every lead in your dashboard and can download them." },
  { icon: MessageCircle, title: "Call or WhatsApp straight away", body: "Big buttons for call, WhatsApp, email and every social link you add." },
  { icon: QrCode, title: "A QR code for every other phone", body: "Older phones without NFC scan the QR on the back of the card and land on the same page." },
  { icon: PenLine, title: "Change it any time", body: "New number, new job, new photos. Edit your page and it's live the moment you save. The card never needs reprinting." },
  { icon: BarChart3, title: "See what's working", body: "Views, shares and saved contacts, counted for you." },
];

const STEPS = [
  { n: "1", title: "Tap", body: "Hold your HighCard near the top of their phone. Or let them scan the QR." },
  { n: "2", title: "Your page opens", body: "In the browser. No app to install, on iPhone or Android." },
  { n: "3", title: "Saved both ways", body: "They save your contact; they can leave theirs for you." },
];

export default async function ProductPage() {
  const s = await getSettings(getDb());
  const prices = planPricesFrom(s);

  return (
    <ProductMotion>
      <div className="min-h-dvh bg-hb-fog text-hb-ink">
        {/* Nav */}
        <header className="sticky top-0 z-40 border-b border-hb-sand/60 bg-hb-fog/85 backdrop-blur-md">
          <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
            <Link href="/product" className="hb-focus rounded-lg" aria-label="HIGHBREED home">
              <HighbreedWordmark />
            </Link>
            <div className="hidden items-center gap-7 text-sm text-stone-600 md:flex">
              <a href="#how" className="hover:text-hb-ink">How it works</a>
              <a href="#features" className="hover:text-hb-ink">Features</a>
              <a href="#plans" className="hover:text-hb-ink">Plans</a>
            </div>
            <div className="flex items-center gap-2">
              <Link href="/login" className="hb-focus rounded-lg px-3 py-2 text-sm font-medium text-hb-ink hover:bg-white">Sign in</Link>
              <Link href="/register" className="hb-focus hidden rounded-lg bg-hb-forest px-4 py-2 text-sm font-semibold text-white hover:bg-hb-deep sm:inline-flex">Start free</Link>
            </div>
          </nav>
        </header>

        <main>
          {/* Hero */}
          <section className="relative overflow-hidden">
            <div className="mx-auto grid max-w-6xl items-center gap-4 px-4 pb-10 pt-10 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:gap-8 lg:pb-24 lg:pt-20">
              <div className="relative z-10">
                <p data-hero-fade className="text-sm font-medium text-hb-forest">NFC business card · live profile page</p>
                <h1 data-split className="mt-4 font-display text-[2.6rem] leading-[1.04] tracking-tight sm:text-6xl lg:text-[4.25rem]">
                  Tap once. Your number is saved in their phone.
                </h1>
                <p data-hero-fade className="mt-6 max-w-xl text-base leading-relaxed text-stone-600 sm:text-lg">
                  HighCard is a card linked to a page you control. Tap it on any phone and they get your contact,
                  your WhatsApp and your work, and you get theirs.
                </p>
                <div data-hero-fade className="mt-8 flex flex-col gap-3 sm:flex-row">
                  <Link href="/register" className="hb-focus inline-flex h-12 items-center justify-center rounded-xl bg-hb-forest px-6 text-[15px] font-semibold text-white transition-colors hover:bg-hb-deep">
                    Start your {s.free_trial_days}-day free trial
                  </Link>
                  <a href="#plans" className="hb-focus inline-flex h-12 items-center justify-center rounded-xl border border-hb-sand bg-white px-6 text-[15px] font-semibold text-hb-ink transition-colors hover:border-hb-leaf/40">
                    See plans
                  </a>
                </div>
                <p data-hero-fade className="mt-5 text-sm text-stone-500">Works on iPhone and Android. Nothing to install.</p>
              </div>
              <CardModel className="-mx-4 h-[300px] sm:mx-0 sm:h-[420px] lg:h-[540px]" />
            </div>
          </section>

          {/* How it works */}
          <section id="how" className="scroll-mt-20 border-y border-hb-sand/60 bg-white">
            <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-24">
              <div data-reveal>
                <h2 data-reveal-item className="font-display text-3xl leading-tight sm:text-[2.6rem]">Three seconds, start to finish</h2>
                <ol className="mt-10 space-y-8">
                  {STEPS.map((st) => (
                    <li key={st.n} data-reveal-item className="grid grid-cols-[2.75rem_1fr] gap-4">
                      <span className="font-display text-3xl leading-none text-hb-gold">{st.n}</span>
                      <span>
                        <span className="block text-lg font-semibold">{st.title}</span>
                        <span className="mt-1 block text-stone-600">{st.body}</span>
                      </span>
                    </li>
                  ))}
                </ol>
              </div>

              {/* Animated phone demo */}
              <div data-demo className="relative mx-auto h-[470px] w-full max-w-[360px]" aria-label="Animation: a HighCard tapped on a phone opens a profile and saves the contact" role="img">
                <div className="absolute left-1/2 top-0 h-[460px] w-[230px] -translate-x-1/2 overflow-hidden rounded-[2.4rem] border-[7px] border-hb-ink bg-hb-fog shadow-[0_30px_60px_-30px_rgba(6,38,29,0.45)]">
                  <div className="mx-auto mt-2 h-4 w-20 rounded-full bg-hb-ink" />
                  <div className="absolute inset-x-0 top-14 grid place-items-center">
                    {[0, 1, 2].map((i) => (
                      <span key={i} data-demo-ring className="absolute h-24 w-24 rounded-full border-2 border-hb-forest/50" />
                    ))}
                  </div>
                  <p className="absolute inset-x-0 top-40 text-center text-xs text-stone-400">Hold card near the top</p>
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
                {/* The card being tapped */}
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

          {/* Features */}
          <section id="features" className="scroll-mt-20">
            <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
              <div data-reveal className="max-w-2xl">
                <h2 data-reveal-item className="font-display text-3xl leading-tight sm:text-[2.6rem]">Everything a paper card can&apos;t do</h2>
                <p data-reveal-item className="mt-4 text-stone-600">One card, one page, kept up to date by you.</p>
              </div>
              <div data-reveal className="mt-12 grid gap-x-12 border-t border-hb-sand/70 sm:grid-cols-2">
                {FEATURES.map((f) => (
                  <div key={f.title} data-reveal-item className="flex gap-4 border-b border-hb-sand/70 py-7">
                    <f.icon aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-hb-forest" strokeWidth={1.75} />
                    <div>
                      <h3 className="font-semibold">{f.title}</h3>
                      <p className="mt-1.5 text-[15px] leading-relaxed text-stone-600">{f.body}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Referral */}
          {s.referral_reward_inr > 0 ? (
            <section className="bg-hb-deep text-white">
              <div data-reveal className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-14 sm:px-6 md:flex-row md:items-center md:justify-between">
                <div data-reveal-item className="max-w-xl">
                  <h2 className="font-display text-3xl leading-tight sm:text-4xl">
                    Refer a customer, get ₹{s.referral_reward_inr.toLocaleString("en-IN")} off your renewal
                  </h2>
                  <p className="mt-3 text-white/70">
                    Every customer gets a personal link. When someone signs up with it and pays for their plan, the credit is yours.
                  </p>
                </div>
                <Link data-reveal-item href="/register" className="hb-focus inline-flex h-12 shrink-0 items-center justify-center rounded-xl bg-hb-goldSoft px-6 text-[15px] font-semibold text-hb-ink hover:bg-hb-gold">
                  Get your link
                </Link>
              </div>
            </section>
          ) : null}

          {/* Plans */}
          <section id="plans" className="scroll-mt-20">
            <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
              <div data-reveal className="max-w-2xl">
                <h2 data-reveal-item className="font-display text-3xl leading-tight sm:text-[2.6rem]">Plans</h2>
                <p data-reveal-item className="mt-4 text-stone-600">
                  Start free for {s.free_trial_days} days. Upgrade when you get your card. Prices include GST.
                </p>
              </div>
              <div data-reveal>
                <PlanCards prices={prices} className="mt-10 [&>article]:transition-shadow [&>article:hover]:shadow-[0_18px_40px_-24px_rgba(6,38,29,0.35)]" />
              </div>
            </div>
          </section>

          {/* Closing CTA */}
          <section className="border-t border-hb-sand/60 bg-white">
            <div data-reveal className="mx-auto max-w-6xl px-4 py-16 text-center sm:px-6">
              <h2 data-reveal-item className="font-display text-3xl sm:text-4xl">Your next introduction takes one tap</h2>
              <div data-reveal-item className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                <Link href="/register" className="hb-focus inline-flex h-12 items-center justify-center rounded-xl bg-hb-forest px-6 text-[15px] font-semibold text-white hover:bg-hb-deep">
                  Start free
                </Link>
                <Link href="/login" className="hb-focus inline-flex h-12 items-center justify-center rounded-xl border border-hb-sand px-6 text-[15px] font-semibold hover:border-hb-leaf/40">
                  Sign in
                </Link>
              </div>
            </div>
          </section>
        </main>

        <footer className="border-t border-hb-sand/60">
          <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-xs text-stone-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p>© {new Date().getFullYear()} HIGHBREED Supplies · highfis.com</p>
            <nav className="flex flex-wrap gap-x-4 gap-y-1 [&_a:hover]:text-hb-ink">
              <Link href="/privacy">Privacy</Link>
              <Link href="/terms">Terms</Link>
              <Link href="/refund">Refunds</Link>
              <Link href="/contact">Contact</Link>
            </nav>
          </div>
        </footer>
      </div>
    </ProductMotion>
  );
}
