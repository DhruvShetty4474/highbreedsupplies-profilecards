import Link from "next/link";
import { SidebarAccount } from "@/components/layout/sidebar-account";
import {
  SaasSidebar,
  type SidebarItem,
} from "@/components/layout/saas-sidebar";
import { getSessionProfile } from "@/lib/auth";
import { redirect } from "next/navigation";
import { isAdminRole } from "@/lib/roles";
import { accessState } from "@/lib/access";

const items: SidebarItem[] = [
  {
    href: "/dashboard",
    label: "Overview",
    icon: "layoutDashboard",
    exact: true,
    description: "Visits, saves & activity",
  },
  {
    href: "/dashboard/contacts",
    label: "Contacts",
    icon: "users",
    description: "Who saved you & shared back",
  },
  {
    href: "/dashboard/pages",
    label: "Customize profile",
    icon: "wrench",
    description: "Photo, links, layout",
  },
  {
    href: "/dashboard/share",
    label: "Share",
    icon: "share",
    description: "QR code & link",
  },
  {
    href: "/dashboard/devices",
    label: "My card",
    icon: "creditCard",
    description: "Your HighCard",
  },
  {
    href: "/dashboard/plan",
    label: "Plan & referrals",
    icon: "wallet",
    description: "Renew, credit, referral link",
  },
  {
    href: "/dashboard/settings",
    label: "Account",
    icon: "settings",
    description: "Email, password",
  },
  {
    href: "/dashboard/help",
    label: "Help & legal",
    icon: "fileText",
    description: "Terms, privacy, refund, contact",
  },
];

// Session + D1 reads: never prerender.
export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await getSessionProfile();
  if (!profile) redirect("/login?next=/dashboard");
  const access = await accessState(profile);
  if (access.kind === "card_unpaid") redirect(`/activate/${encodeURIComponent(access.token)}`);
  if (access.kind === "expired") redirect("/activate");
  if (access.kind === "renew") redirect("/renew");

  return (
    <div className="min-h-dvh bg-hb-fog">
      <SaasSidebar
        title="Customer"
        items={items}
        footer={
          <SidebarAccount
            name={profile.full_name || profile.username}
            sub={`@${profile.username}`}
            links={[
              ...(profile.role === "manager" || isAdminRole(profile.role) ? [{ href: "/manager", label: "Manager dashboard" }] : []),
              ...(isAdminRole(profile.role) ? [{ href: "/admin", label: "Admin console" }] : []),
            ]}
          />
        }
      />
      <div className="lg:pl-[280px] xl:pl-[300px]">
        <main className="mx-auto w-full min-w-0 max-w-[1400px] px-3 py-5 sm:py-6 sm:px-6 lg:px-8">
          {access.kind === "trial" ? (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-hb-gold/40 bg-[#FFF8E6] px-4 py-3 text-sm text-[#5C4A12]">
              <p>
                <strong>Free trial:</strong> {access.daysLeft} day{access.daysLeft === 1 ? "" : "s"} left.
                Activate a HighCard to keep your profile live after that.
              </p>
            </div>
          ) : access.kind === "paid" && access.graceDaysLeft ? (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-hb-gold/40 bg-[#FFF8E6] px-4 py-3 text-sm text-[#5C4A12]">
              <p>
                <strong>Your plan has ended.</strong> Renew within {access.graceDaysLeft} day{access.graceDaysLeft === 1 ? "" : "s"} to keep your profile live.
              </p>
              <Link href="/dashboard/plan" className="font-semibold text-hb-forest underline underline-offset-4">Renew now</Link>
            </div>
          ) : null}
          {children}
        </main>
      </div>
    </div>
  );
}
