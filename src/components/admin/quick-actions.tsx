import { BarChart3, ChevronRight, CreditCard, Cpu, ReceiptText, Share2, UserPlus } from "lucide-react";
import Link from "next/link";

const actions = [
  { href: "/admin/customers", label: "Customers", hint: "Create & edit profiles", icon: UserPlus },
  { href: "/admin/share", label: "Share pages", hint: "QR code & link", icon: Share2 },
  { href: "/admin/cards", label: "Card inventory", hint: "Generate batches", icon: CreditCard },
  { href: "/admin/programming", label: "NFC programming", hint: "Write & verify chips", icon: Cpu },
  { href: "/admin/requests", label: "Requests", hint: "Activation codes", icon: ReceiptText },
  { href: "/admin/reports", label: "Reports", hint: "Sales, GST · Excel", icon: BarChart3 },
];

export function AdminQuickActions() {
  return (
    <section aria-labelledby="qa-title">
      <h2 id="qa-title" className="mb-3 text-sm font-semibold text-hb-forest">Quick actions</h2>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2">
        {actions.map(({ href, label, hint, icon: Icon }, i) => (
          <Link
            key={href}
            href={href}
            style={{ animationDelay: `${120 + i * 40}ms` }}
            className="hb-focus group flex animate-fade-up items-center gap-3 rounded-xl border border-hb-sand/80 bg-white p-3 transition lg:min-h-[96px] lg:flex-col lg:items-start lg:gap-2 lg:p-4 hover:-translate-y-0.5 hover:border-hb-leaf/40 hover:shadow-soft active:translate-y-0"
          >
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-hb-fog text-hb-forest transition-colors group-hover:bg-hb-deep group-hover:text-white">
              <Icon className="h-4 w-4" />
            </span>
            <span className="min-w-0 flex-1 lg:w-full">
              <span className="block truncate text-sm font-semibold text-hb-ink">{label}</span>
              <span className="block truncate text-xs text-hb-leaf">{hint}</span>
            </span>
            <ChevronRight className="hidden h-4 w-4 shrink-0 text-hb-leaf/60 transition-transform group-hover:translate-x-0.5 sm:block lg:hidden" />
          </Link>
        ))}
      </div>
    </section>
  );
}
