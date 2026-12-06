import { SignOutButton } from "@/components/auth/sign-out-button";
import {
  SaasSidebar,
  type SidebarItem,
} from "@/components/layout/saas-sidebar";
import { getSessionProfile } from "@/lib/auth";
import Link from "next/link";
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

  return (
    <div className="min-h-dvh bg-hb-fog">
      <SaasSidebar
        title="Customer"
        subtitle="Your digital card, visitors and contacts."
        items={items}
        footer={
          <div className="space-y-3">
            <div>
              <p className="truncate text-sm font-semibold text-white">
                {profile.full_name}
              </p>
              <p className="truncate text-xs text-white/55">
                @{profile.username}
              </p>
            </div>
            {profile.role === "manager" || isAdminRole(profile.role) ? (
              <Link href="/manager" className="block text-xs font-semibold text-hb-mint">
                Open Manager Dashboard →
              </Link>
            ) : null}
            {isAdminRole(profile.role) ? (
              <Link
                href="/admin"
                className="block text-xs font-semibold text-hb-mint"
              >
                Open Admin Console →
              </Link>
            ) : null}
            <SignOutButton variant="onDark" />
          </div>
        }
      />
      <div className="lg:pl-[280px] xl:pl-[300px]">
        <main className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8">
          {access.kind === "trial" ? (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-hb-gold/40 bg-[#FFF8E6] px-4 py-3 text-sm text-[#5C4A12]">
              <p>
                <strong>Free trial:</strong> {access.daysLeft} day{access.daysLeft === 1 ? "" : "s"} left.
                Activate a HighCard to keep your profile live after that.
              </p>
            </div>
          ) : null}
          {children}
        </main>
      </div>
    </div>
  );
}
