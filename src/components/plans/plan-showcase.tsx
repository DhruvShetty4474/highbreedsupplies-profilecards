import { Check } from "lucide-react";
import { Cta } from "@/components/product/cta";
import { plans, type Plan, type PlanPrices } from "@/components/plans/plan-cards";

function Price({ p, dark }: { p: Plan; dark?: boolean }) {
  const isNum = p.price.startsWith("₹");
  return (
    <div className="min-h-[6.5rem]">
      <p className={`h-6 text-sm ${dark ? "text-hb-fog/45" : "text-stone-400"}`}>{p.was ? <s>{p.was}</s> : null}</p>
      <p className="flex items-baseline gap-2">
        <span className={`font-display leading-none ${isNum ? "text-6xl" : "text-[2.6rem]"}`}>{p.price}</span>
        {p.period ? <span className={dark ? "text-hb-fog/60" : "text-stone-500"}>{p.period}</span> : null}
      </p>
    </div>
  );
}

function Features({ items, dark }: { items: string[]; dark?: boolean }) {
  return (
    <ul className="space-y-3 text-[15px]">
      {items.map((f) => (
        <li key={f} className="flex gap-3">
          <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full ${dark ? "bg-hb-goldSoft/15 text-hb-goldSoft" : "bg-hb-forest/10 text-hb-forest"}`}>
            <Check aria-hidden className="h-3 w-3" strokeWidth={3} />
          </span>
          <span className={dark ? "text-hb-fog/85" : "text-stone-700"}>{f}</span>
        </li>
      ))}
    </ul>
  );
}

const card = "flex flex-col rounded-[1.75rem] p-7 sm:p-8";

/** Landing-page plans: three columns, Professional raised in the middle, Enterprise marked "coming soon". */
export function PlanShowcase({ prices }: { prices: PlanPrices }) {
  const [free, pro, ent] = plans(prices);
  const entShown = 7;
  return (
    <div className="grid items-stretch gap-4 lg:grid-cols-3 lg:gap-5">
      <article data-plan className={`${card} border border-hb-ink/10 bg-white lg:my-6`}>
        <Head name={free.name} tag={free.note} />
        <p className="mt-2 text-stone-500">Try every feature on your page.</p>
        <div className="mt-8"><Price p={free} /></div>
        <div className="mt-10"><Cta href="/register" variant="outline" block>Start free trial</Cta></div>
        <div className="my-7 h-px bg-hb-ink/10" />
        <Features items={free.features} />
      </article>

      <article data-plan className={`${card} hb-grain relative overflow-hidden bg-hb-deep text-hb-fog shadow-[0_40px_80px_-40px_rgba(6,38,29,0.7)]`}>
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-hb-goldSoft/15 blur-3xl" />
        <div className="relative">
          <Head name={pro.name} tag="Most popular" gold />
          <p className="mt-2 text-hb-fog/60">Your HighCard and the full page, for a year.</p>
          <div className="mt-8"><Price p={pro} dark /></div>
          <div className="mt-10"><Cta href="/register" variant="gold" block>Get Professional</Cta></div>
          <div className="my-7 h-px bg-hb-fog/15" />
          <Features items={pro.features} dark />
        </div>
      </article>

      <article data-plan className={`${card} border border-dashed border-hb-ink/20 bg-hb-fog/60 lg:my-6`}>
        <Head name={ent.name} tag="Coming soon" />
        <p className="mt-2 text-stone-500">For teams and companies.</p>
        <div className="relative mt-8">
          <Price p={ent} />
          {ent.extra ? <p className="absolute left-0 top-full mt-1 text-xs text-stone-500">{ent.extra}</p> : null}
        </div>
        <div className="mt-10"><Cta href="mailto:hifissupport@gmail.com?subject=Enterprise%20plan" variant="dark" block>Join the waitlist</Cta></div>
        <div className="my-7 h-px bg-hb-ink/10" />
        <Features items={ent.features.slice(0, entShown)} />
        {ent.features.length > entShown ? (
          <details className="group mt-3">
            <summary className="cursor-pointer list-none pl-8 text-sm font-medium text-hb-forest hover:underline">
              <span className="group-open:hidden">+ {ent.features.length - entShown} more</span>
              <span className="hidden group-open:inline">Show less</span>
            </summary>
            <div className="mt-3"><Features items={ent.features.slice(entShown)} /></div>
          </details>
        ) : null}
      </article>
    </div>
  );
}

function Head({ name, tag, gold }: { name: string; tag?: string; gold?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h3 className="font-display text-2xl">{name}</h3>
      {tag ? (
        <span className={`rounded-full px-3 py-1 text-xs font-medium ${gold ? "bg-hb-goldSoft text-hb-ink" : "bg-hb-ink/5 text-stone-600"}`}>{tag}</span>
      ) : null}
    </div>
  );
}
