import { SITE_NAME, SUPPORT_EMAIL, SUPPORT_PHONE } from "@/lib/utils";
import { FileText, Mail, Phone, ReceiptText, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";

export const metadata = { title: "Help & legal" };

const LINKS = [
  { href: "/terms", label: "Terms of Service", icon: FileText },
  { href: "/privacy", label: "Privacy & Data Liability Policy", icon: ShieldCheck },
  { href: "/refund", label: "Refund Policy", icon: ReceiptText },
  { href: "/contact", label: "Contact us", icon: Mail },
];

export default function HelpPage() {
  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader title="Help & policies" sub="Our terms, how we handle your data, and how to reach us" />

      <ul className="animate-fade-up divide-y divide-hb-sand/60 overflow-hidden rounded-xl border border-hb-sand/80 bg-white">
        {LINKS.map(({ href, label, icon: Icon }) => (
          <li key={href}>
            <Link href={href} className="hb-focus group flex items-center gap-3 px-4 py-3 text-sm text-hb-ink transition-colors hover:bg-hb-fog">
              <Icon className="h-4 w-4 shrink-0 text-stone-500" />
              <span className="flex-1">{label}</span>
              <ChevronRight className="h-4 w-4 text-stone-400 transition-colors group-hover:text-hb-ink" />
            </Link>
          </li>
        ))}
      </ul>

      <section className="animate-fade-up rounded-xl border border-hb-sand/80 bg-white p-5 sm:p-6">
        <h2 className="text-base font-semibold text-hb-ink">Contact &amp; Grievance Officer</h2>
        <ul className="mt-3 space-y-2.5 text-sm text-stone-600">
          <li>Website: {SITE_NAME}</li>
          <li className="flex items-center gap-2">
            <Mail className="h-4 w-4 text-stone-400" />
            <a href={`mailto:${SUPPORT_EMAIL}`} className="hb-focus rounded font-semibold text-hb-forest underline-offset-4 hover:underline">{SUPPORT_EMAIL}</a>
          </li>
          <li className="flex items-center gap-2">
            <Phone className="h-4 w-4 text-stone-400" />
            <a href={`tel:${SUPPORT_PHONE.replace(/\s/g, "")}`} className="hb-focus rounded font-semibold tabular-nums text-hb-forest underline-offset-4 hover:underline">{SUPPORT_PHONE}</a>
          </li>
        </ul>
      </section>

      <p className="text-xs text-stone-500">All rights reserved under HIGHBREED SUPPLIES.</p>
    </div>
  );
}
