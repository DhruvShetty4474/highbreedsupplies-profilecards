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
    <div className="max-w-3xl">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-hb-leaf">My card</p>
        <h1 className="mt-1 font-display text-4xl text-hb-ink">Your HighCard</h1>
      </header>

      {mine.length === 0 ? (
        <section className="mt-8 overflow-hidden rounded-3xl border border-hb-sand/80 bg-white shadow-soft">
          <div className="bg-[linear-gradient(135deg,#062E24,#0B5C45_60%,#D4A017_140%)] px-6 py-8 text-white sm:px-8">
            <CreditCard className="h-8 w-8 text-hb-goldSoft" />
            <h2 className="mt-4 font-display text-3xl">Get your HighCard</h2>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-white/80">
              One tap shares your profile and saves your contact on any phone. No app needed.
            </p>
          </div>
          <div className="grid gap-4 p-6 sm:grid-cols-2 sm:p-8">
            <div className="rounded-2xl border border-hb-sand/80 p-5">
              <Mail className="h-5 w-5 text-hb-action" />
              <p className="mt-3 font-semibold text-hb-ink">Order a card</p>
              <p className="mt-1 text-sm text-hb-leaf">Write to us and we&apos;ll arrange your card.</p>
              <a
                href={mail}
                className="mt-4 inline-flex h-11 items-center rounded-xl bg-hb-cta px-4 text-sm font-semibold text-hb-ink"
              >
                Get a card
              </a>
              <p className="mt-2 break-all text-xs text-hb-leaf">{SUPPORT_EMAIL}</p>
            </div>
            <div className="rounded-2xl border border-hb-sand/80 p-5">
              <Nfc className="h-5 w-5 text-hb-action" />
              <p className="mt-3 font-semibold text-hb-ink">Already have one?</p>
              <p className="mt-1 text-sm text-hb-leaf">
                Hold it to the back of your phone (or scan its QR code) and enter the activation code
                your manager gave you. It links to this account automatically.
              </p>
            </div>
          </div>
        </section>
      ) : (
        <section className="mt-8 space-y-3">
          {mine.map((card) => {
            const st = STATUS[card.status];
            return (
              <article
                key={card.card_id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-hb-sand/80 bg-white p-5 shadow-soft"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-hb-mist text-hb-action">
                    <CreditCard className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-mono font-semibold text-hb-ink">{card.card_id}</p>
                    <p className="text-xs text-hb-leaf">
                      {card.activated_at
                        ? `Active since ${new Date(card.activated_at).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })}`
                        : "HighCard"}
                    </p>
                  </div>
                </div>
                {card.status === "RESERVED" ? (
                  <Link
                    href={`/activate/${card.public_token}`}
                    className="inline-flex min-h-11 items-center rounded-xl bg-hb-action px-4 text-sm font-semibold text-white"
                  >
                    Finish payment →
                  </Link>
                ) : st ? (
                  <Badge tone={st.tone}>{st.label}</Badge>
                ) : null}
              </article>
            );
          })}
          <p className="pt-2 text-sm text-hb-leaf">
            Lost your card or need another?{" "}
            <a href={`mailto:${SUPPORT_EMAIL}`} className="font-semibold text-hb-action">
              Contact support
            </a>
          </p>
        </section>
      )}
      {invoices.length ? (
        <section className="mt-10">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-[0.14em] text-hb-leaf">Invoices</h2>
          <ul className="divide-y divide-hb-sand/70 overflow-hidden rounded-2xl border border-hb-sand/80 bg-white shadow-soft">
            {invoices.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                <div className="min-w-0">
                  <p className="font-semibold text-hb-ink">{o.invoice_no}</p>
                  <p className="text-xs text-hb-leaf">
                    {o.card_id} ·{" "}
                    {o.paid_at ? new Date(o.paid_at).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" }) : ""} ·{" "}
                    {formatInr(o.amount_paise)}
                  </p>
                </div>
                <Link
                  href={`/invoice/${o.id}`}
                  className="inline-flex h-10 items-center gap-2 rounded-xl border border-hb-sand bg-white px-4 text-sm font-semibold text-hb-action hover:bg-hb-mist"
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
