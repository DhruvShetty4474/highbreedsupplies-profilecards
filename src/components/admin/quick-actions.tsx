import { BarChart3, CreditCard, Cpu, ReceiptText, Share2, UserPlus } from "lucide-react";
import Link from "next/link";

const actions = [
  { href: "/admin/customers", label: "Customers", hint: "Create & edit profiles", icon: UserPlus },
  { href: "/admin/share", label: "Share pages", hint: "QR code & link", icon: Share2 },
  { href: "/admin/cards", label: "Card inventory", hint: "Generate batches", icon: CreditCard },
  { href: "/admin/programming", label: "NFC programming", hint: "Write & verify chips", icon: Cpu },
  { href: "/admin/requests", label: "Requests", hint: "Activation codes", icon: ReceiptText },
  { href: "/admin/reports", label: "Reports", hint: "Sales, GST · Excel", icon: BarChart3 },
];

/** Compact list of shortcuts: 2 columns on phones/tablets, one list in the desktop column. */
export function AdminQuickActions({ className = "" }: { className?: string }) {
  return (
    <section aria-labelledby="qa-title" className={className}>
      <h2 id="qa-title" className="mb-2 text-[13px] font-semibold text-hb-forest">Shortcuts</h2>
      <ul className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-hb-sand/80 bg-hb-sand/60 sm:grid-cols-3">
        {actions.map(({ href, label, hint, icon: Icon }) => (
          <li key={href} className="bg-white">
            <Link href={href} className="hb-focus group flex items-center gap-3 px-3 py-2.5 transition-colors hover:bg-hb-fog">
              <Icon className="h-4 w-4 shrink-0 text-stone-500" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-hb-ink">{label}</span>
                <span className="hidden truncate text-xs text-stone-500 sm:block">{hint}</span>
              </span>
              
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
