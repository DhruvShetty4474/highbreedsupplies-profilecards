import { SITE_NAME, SUPPORT_EMAIL, SUPPORT_PHONE } from "@/lib/utils";
import { FileText, Mail, Phone, ReceiptText, ShieldCheck } from "lucide-react";
import Link from "next/link";

export const metadata = { title: "Help & legal" };

const LINKS = [
  { href: "/terms", label: "Terms of Service", icon: FileText },
  { href: "/privacy", label: "Privacy & Data Liability Policy", icon: ShieldCheck },
  { href: "/refund", label: "Refund Policy", icon: ReceiptText },
  { href: "/contact", label: "Contact us", icon: Mail },
];

export default function HelpPage() {
  return (
    <div className="max-w-3xl">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-hb-leaf">Help &amp; legal</p>
        <h1 className="mt-1 font-display text-4xl text-hb-ink">Help &amp; policies</h1>
      </header>

      <section className="mt-8 grid gap-3 sm:grid-cols-2">
        {LINKS.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="flex items-center gap-3 rounded-2xl border border-hb-sand/80 bg-white p-4 shadow-soft transition hover:border-hb-action/40"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-hb-mist text-hb-action">
              <Icon className="h-5 w-5" />
            </span>
            <span className="font-semibold text-hb-ink">{label}</span>
          </Link>
        ))}
      </section>

      <section className="mt-6 rounded-2xl border border-hb-sand/80 bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-2xl text-hb-ink">Contact &amp; Grievance Officer</h2>
        <ul className="mt-4 space-y-3 text-sm text-hb-forest">
          <li>Website: {SITE_NAME}</li>
          <li className="flex items-center gap-2">
            <Mail className="h-4 w-4 text-hb-action" />
            <a href={`mailto:${SUPPORT_EMAIL}`} className="font-semibold text-hb-action">{SUPPORT_EMAIL}</a>
          </li>
          <li className="flex items-center gap-2">
            <Phone className="h-4 w-4 text-hb-action" />
            <a href={`tel:${SUPPORT_PHONE.replace(/\s/g, "")}`} className="font-semibold text-hb-action">{SUPPORT_PHONE}</a>
          </li>
        </ul>
      </section>

      <p className="mt-6 text-xs text-hb-leaf">All rights reserved under HIGHBREED SUPPLIES.</p>
    </div>
  );
}
