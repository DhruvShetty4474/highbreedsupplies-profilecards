import { SITE_NAME, SUPPORT_EMAIL, SUPPORT_PHONE } from "@/lib/utils";
import { FileText, Mail, Phone, ReceiptText, ShieldCheck } from "lucide-react";
import { ChevronDown } from "lucide-react";
import { PrivacyText, RefundText, TermsText } from "@/components/legal/policies";
import { PageHeader } from "@/components/ui/page-header";
import { OpenFromHash } from "@/components/legal/open-from-hash";

export const metadata = { title: "Help & legal" };

const POLICIES = [
  { id: "terms", label: "Terms of Service", icon: FileText, Text: TermsText },
  { id: "privacy", label: "Privacy & Data Liability Policy", icon: ShieldCheck, Text: PrivacyText },
  { id: "refund", label: "Refund Policy", icon: ReceiptText, Text: RefundText },
];

export default function HelpPage() {
  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader title="Help & policies" sub="Our terms, how we handle your data, and how to reach us" />

      <OpenFromHash />
      {/* Policies open right here (no new page). Native <details>: keyboard + screen readers for free. */}
      <div className="animate-fade-up divide-y divide-hb-sand/60 overflow-hidden rounded-xl border border-hb-sand/80 bg-white">
        {POLICIES.map(({ id, label, icon: Icon, Text }) => (
          <details key={id} id={id} name="policies" className="group scroll-mt-6">
            <summary className="hb-focus flex cursor-pointer list-none items-center gap-3 px-4 py-3 text-sm text-hb-ink transition-colors hover:bg-hb-fog [&::-webkit-details-marker]:hidden">
              <Icon className="h-4 w-4 shrink-0 text-stone-500" />
              <span className="flex-1 font-medium">{label}</span>
              <ChevronDown className="h-4 w-4 text-stone-400 transition-transform duration-200 group-open:rotate-180" />
            </summary>
            <div className="max-h-[60vh] overflow-y-auto border-t border-hb-sand/60 px-5 py-4 text-sm leading-relaxed text-stone-700 [&_h2]:mt-5 [&_h2]:text-[15px] [&_h2]:font-semibold [&_h2]:text-hb-ink [&_h2:first-child]:mt-0 [&_li]:mt-1.5 [&_p]:mt-2 [&_strong]:font-semibold [&_strong]:text-hb-ink [&_ul]:mt-2 [&_ul]:list-disc [&_ul]:pl-5">
              <Text />
              <p className="!mt-4 text-xs text-stone-500">Last updated 6 December 2026</p>
            </div>
          </details>
        ))}
        <a href="#contact" className="hb-focus flex items-center gap-3 px-4 py-3 text-sm text-hb-ink transition-colors hover:bg-hb-fog">
          <Mail className="h-4 w-4 shrink-0 text-stone-500" />
          <span className="flex-1 font-medium">Contact us</span>
          <ChevronDown className="h-4 w-4 text-stone-400" />
        </a>
      </div>

      <section id="contact" className="animate-fade-up scroll-mt-6 rounded-xl border border-hb-sand/80 bg-white p-5 sm:p-6">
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
