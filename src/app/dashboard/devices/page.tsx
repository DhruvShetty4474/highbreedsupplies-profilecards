import { Badge } from "@/components/ui/badge";
import { and, desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { formatInr } from "@/lib/orders";
import { FileDown } from "lucide-react";
import { getSessionProfile } from "@/lib/auth";
import { fetchCardsForUser } from "@/lib/data";
import { SUPPORT_EMAIL } from "@/lib/utils";
import { CreditCard, Mail, Nfc } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PageHeader, SectionTitle, btnPrimary, btnSecondary } from "@/components/ui/page-header";

export const metadata = { title: "My card" };

const STATUS: Record<string, { label: string; tone: "success" | "warn" | "danger" }> = {
  ACTIVE: { label: "Active", tone: "success" },
  RESERVED: { label: "Awaiting payment", tone: "warn" },
  BLOCKED: { label: "Deactivated", tone: "danger" },
};

export default async function DashboardDevicesPage() {
  const profile = await getSessionProfile();
  if (!profile) redirect("/login");
  const [allCards, invoices] = await Promise.all([
    fetchCardsForUser(profile.user_id),
    getDb()
      .select()
      .from(schema.orders)
      .where(and(eq(schema.orders.user_id, profile.user_id), eq(schema.orders.status, "PAID")))
      .orderBy(desc(schema.orders.paid_at)),
  ]);
  const mine = allCards.filter((c) => c.status !== "UNCLAIMED");
  const mail = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("I'd like a HighCard")}&body=${encodeURIComponent(
    `Hi, I'd like to get a HighCard for my profile @${profile.username}.\n\nName: ${profile.full_name}\nPhone: `
  )}`;

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader title="Your HighCard" sub="Your card, its status and your invoices" />

      {mine.length === 0 ? (
        <section className="animate-fade-up overflow-hidden rounded-xl border border-hb-sand/80 bg-white">
          <div className="bg-[linear-gradient(135deg,#062E24,#0B5C45_60%,#D4A017_140%)] px-6 py-8 text-white sm:px-8">
            <CreditCard className="h-8 w-8 text-hb-goldSoft" />
            <h2 className="mt-4 font-display text-2xl sm:text-3xl">Get your HighCard</h2>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-white/80">
              One tap shares your profile and saves your contact on any phone. No app needed.
            </p>
          </div>
          <div className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
            <div className="rounded-lg border border-hb-sand/80 p-5">
              <Mail className="h-5 w-5 text-stone-500" />
              <p className="mt-3 font-semibold text-hb-ink">Order a card</p>
              <p className="mt-1 text-sm text-stone-500">Write to us and we&apos;ll arrange your card.</p>
              <a
                href={mail}
                className={`${btnPrimary} mt-4`}
              >
                Get a card
              </a>
              <p className="mt-2 break-all text-xs text-stone-500">{SUPPORT_EMAIL}</p>
            </div>
            <div className="rounded-lg border border-hb-sand/80 p-5">
              <Nfc className="h-5 w-5 text-stone-500" />
              <p className="mt-3 font-semibold text-hb-ink">Already have one?</p>
              <p className="mt-1 text-sm text-stone-500">
                Hold it to the back of your phone (or scan its QR code) and enter the activation code
                your manager gave you. It links to this account automatically.
              </p>
            </div>
          </div>
        </section>
      ) : (
        <section className="animate-fade-up space-y-3">
          {mine.map((card) => {
            const st = STATUS[card.status];
            return (
              <article
                key={card.card_id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-hb-sand/80 bg-white p-4 sm:p-5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-hb-fog text-hb-forest ring-1 ring-hb-sand/70">
                    <CreditCard className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-mono font-semibold text-hb-ink">{card.card_id}</p>
                    <p className="text-xs text-stone-500">
                      {card.activated_at
                        ? `Active since ${new Date(card.activated_at).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })}`
                        : "HighCard"}
                    </p>
                  </div>
                </div>
                {card.status === "RESERVED" ? (
                  <Link
                    href={`/activate/${card.public_token}`}
                    className={btnPrimary}
                  >
                    Finish payment
                  </Link>
                ) : st ? (
                  <Badge tone={st.tone}>{st.label}</Badge>
                ) : null}
              </article>
            );
          })}
          <p className="pt-1 text-sm text-stone-500">
            Lost your card or need another?{" "}
            <a href={`mailto:${SUPPORT_EMAIL}`} className="hb-focus rounded font-semibold text-hb-forest underline-offset-4 hover:underline">
              Contact support
            </a>
          </p>
        </section>
      )}
      {invoices.length ? (
        <section className="animate-fade-up">
          <SectionTitle>Invoices</SectionTitle>
          <ul className="divide-y divide-hb-sand/60 overflow-hidden rounded-xl border border-hb-sand/80 bg-white">
            {invoices.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5">
                <div className="min-w-0">
                  <p className="font-medium text-hb-ink">{o.invoice_no}</p>
                  <p className="text-xs tabular-nums text-stone-500">
                    {o.card_id} ·{" "}
                    {o.paid_at ? new Date(o.paid_at).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" }) : ""} ·{" "}
                    {formatInr(o.amount_paise)}
                  </p>
                </div>
                <Link
                  href={`/invoice/${o.id}`}
                  className={btnSecondary}
                >
                  <FileDown className="h-4 w-4" /> Download invoice
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
