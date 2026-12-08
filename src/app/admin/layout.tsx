import { SignOutButton } from "@/components/auth/sign-out-button";
import {
  SaasSidebar,
  type SidebarItem,
} from "@/components/layout/saas-sidebar";
import { getSessionProfile } from "@/lib/auth";
import Link from "next/link";
import { redirect } from "next/navigation";
import { isAdminRole } from "@/lib/roles";
import { getDb } from "@/db";
import { pendingRequestCount } from "@/lib/code-requests";

const items: SidebarItem[] = [
  {
    href: "/admin",
    label: "Overview",
    icon: "layoutDashboard",
    exact: true,
    description: "Card & customer metrics",
  },
  {
    href: "/admin/customers",
    section: "People",
    label: "Customers",
    icon: "users",
    description: "Create & edit profiles",
  },
  {
    href: "/admin/share",
    section: "People",
    label: "Share pages",
    icon: "share",
    description: "QR, link & Quick Share",
  },
  {
    href: "/admin/managers",
    section: "People",
    label: "Managers",
    icon: "users",
    description: "All managers, payments & customers",
  },
  {
    href: "/admin/cards",
    section: "Cards",
    label: "Card inventory",
    icon: "creditCard",
    description: "Generate NFC/QR batches",
  },
  {
    href: "/admin/programming",
    section: "Cards",
    label: "NFC programming",
    icon: "cpu",
    description: "Write URL + verify chip",
  },
  {
    href: "/admin/requests",
    section: "Cards",
    label: "Requests",
    icon: "receipt",
    description: "Approve extra activation codes",
  },
  {
    href: "/admin/payroll",
    section: "Finance",
    label: "Payroll",
    icon: "wallet",
    description: "Manager salary & commission",
  },
  {
    href: "/admin/reports",
    section: "Finance",
    label: "Reports",
    icon: "chart",
    description: "Sales, GST, stock · Excel",
  },
  {
    href: "/admin/settings",
    section: "System",
    label: "Settings",
    icon: "settings",
    description: "Price, GST, invoice details",
  },
];

// Session + D1 reads: never prerender.
export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await getSessionProfile();
  if (!profile) redirect("/login?next=/admin");
  if (!isAdminRole(profile.role)) redirect("/dashboard");
  // Show how many code requests are waiting, right in the menu.
  const pending = await pendingRequestCount(getDb()).catch(() => 0);
  const nav = items.map((i) =>
    i.href === "/admin/requests" && pending ? { ...i, label: `Requests (${pending})` } : i
  );

  return (
    <div className="min-h-dvh bg-hb-fog">
      <SaasSidebar
        title="Admin"
        subtitle="Provision HighCards, create customers, and program NTAG213 chips."
        items={
          profile.role === "superadmin"
            ? [
                ...nav.slice(0, -1),
                {
                  href: "/admin/admins",
                  label: "Admins",
                  icon: "users",
                  section: "System",
                  description: "Create & remove admins",
                },
                nav[nav.length - 1],
              ]
            : nav
        }
        footer={
          <div className="space-y-3">
            <div>
              <p className="truncate text-sm font-semibold text-white">
                {profile.full_name}
              </p>
              <p className="text-xs text-white/55">Administrator</p>
            </div>
            <Link href="/manager" className="block text-xs font-semibold text-hb-mint">
              Manager dashboard (all managers) →
            </Link>
            <SignOutButton variant="onDark" />
          </div>
        }
      />
      <div className="lg:pl-[280px] xl:pl-[300px]">
        <main className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
