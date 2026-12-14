import { Check } from "lucide-react";
import { Cta } from "@/components/product/cta";
import { plans, type Plan, type PlanPrices } from "@/components/plans/plan-cards";

function Price({ p, dark }: { p: Plan; dark?: boolean }) {
  const isNum = p.price.startsWith("₹");
  return (
    <div className="flex flex-wrap items-baseline gap-x-3">
      {p.was ? <s className={dark ? "text-hb-fog/40" : "text-stone-400"}>{p.was}</s> : null}
      <span className={`font-display leading-none ${isNum ? "text-6xl sm:text-7xl" : "text-4xl"}`}>{p.price}</span>
      {p.period ? <span className={dark ? "text-hb-fog/60" : "text-stone-500"}>{p.period}</span> : null}
    </div>
  );
}

function Features({ items, dark, cols = "sm:grid-cols-2" }: { items: string[]; dark?: boolean; cols?: string }) {
  return (
    <ul className={`grid gap-x-6 gap-y-2.5 text-[15px] ${cols}`}>
      {items.map((f) => (
        <li key={f} className="flex gap-2.5">
          <Check aria-hidden className={`mt-0.5 h-4 w-4 shrink-0 ${dark ? "text-hb-goldSoft" : "text-hb-forest"}`} />
          <span className={dark ? "text-hb-fog/85" : "text-stone-700"}>{f}</span>
        </li>
      ))}
    </ul>
  );
}

/** Landing-page plans: the two plans you can buy now side by side, Enterprise as a wide "coming soon" panel. */
export function PlanShowcase({ prices }: { prices: PlanPrices }) {
  const [free, pro, ent] = plans(prices);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-[0.85fr_1.15fr]">
        <article data-plan className="flex flex-col rounded-3xl border border-hb-ink/10 bg-white p-7 sm:p-9">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-medium">{free.name}</h3>
            <span className="rounded-full bg-hb-fog px-3 py-1 text-xs text-stone-600 ring-1 ring-hb-ink/10">{free.note}</span>
          </div>
          <div className="mt-8"><Price p={free} /></div>
          <p className="mt-3 text-stone-500">Try everything on your page. No card needed.</p>
          <div className="my-8 h-px bg-hb-ink/10" />
          <Features items={free.features} cols="" />
          <div className="mt-auto pt-10">
            <Cta href="/register" variant="outline" className="w-full">Start free trial</Cta>
          </div>
        </article>

        <article data-plan className="hb-grain relative flex flex-col overflow-hidden rounded-3xl bg-hb-deep p-7 text-hb-fog sm:p-9">
          <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-hb-goldSoft/10 blur-3xl" />
          <div className="relative flex items-center justify-between">
            <h3 className="text-lg font-medium">{pro.name}</h3>
            <span className="rounded-full bg-hb-goldSoft px-3 py-1 text-xs font-semibold text-hb-ink">Most popular</span>
          </div>
          <div className="relative mt-8"><Price p={pro} dark /></div>
          <p className="relative mt-3 text-hb-fog/60">Your HighCard plus everything, for a full year.</p>
          <div className="relative my-8 h-px bg-hb-fog/15" />
          <div className="relative"><Features items={pro.features} dark /></div>
          <div className="relative mt-10"><Cta href="/register" variant="gold" className="w-full">Get Professional</Cta></div>
        </article>
      </div>

      <article data-plan className="grid gap-8 rounded-3xl border border-hb-ink/10 bg-white p-7 sm:p-9 lg:grid-cols-[18rem_1fr] lg:gap-12">
        <div>
          <div className="flex items-center gap-3">
            <h3 className="text-lg font-medium">{ent.name}</h3>
            <span className="rounded-full bg-hb-fog px-3 py-1 text-xs text-stone-600 ring-1 ring-hb-ink/10">Coming soon</span>
          </div>
          <div className="mt-8"><Price p={ent} /></div>
          {ent.extra ? <p className="mt-3 text-sm text-stone-500">{ent.extra}</p> : null}
          <div className="mt-8"><Cta href="mailto:hifissupport@gmail.com?subject=Enterprise%20plan" size="sm">Join the waitlist</Cta></div>
        </div>
        <Features items={ent.features} cols="sm:grid-cols-2 xl:grid-cols-3" />
      </article>
    </div>
  );
}
