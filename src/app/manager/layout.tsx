import { SidebarAccount } from "@/components/layout/sidebar-account";
import { SaasSidebar, type SidebarItem } from "@/components/layout/saas-sidebar";
import { getSessionProfile } from "@/lib/auth";
import { redirect } from "next/navigation";
import { isAdminRole } from "@/lib/roles";

const items: SidebarItem[] = [
  {
    href: "/manager",
    label: "Dashboard",
    icon: "banknote",
    exact: true,
    description: "Sales, payments & invoices",
  },
  {
    href: "/manager/cards",
    label: "Card inventory",
    icon: "creditCard",
    description: "Your cards · search & activate",
  },
  {
    href: "/manager/customers",
    label: "My customers",
    icon: "users",
    description: "Everyone you referred",
  },
];

export const dynamic = "force-dynamic";

export default async function ManagerLayout({ children }: { children: React.ReactNode }) {
  const profile = await getSessionProfile();
  if (!profile) redirect("/login?next=/manager");
  if (profile.role !== "manager" && !isAdminRole(profile.role)) redirect("/dashboard");

  return (
    <div className="min-h-dvh bg-hb-fog">
      <SaasSidebar
        title="Manager"
        items={items}
        footer={
          <SidebarAccount
            name={profile.full_name || profile.username}
            sub={isAdminRole(profile.role) ? "Administrator" : "Manager"}
            links={[
              ...(profile.role === "manager" ? [{ href: "/dashboard", label: "My own card & profile" }] : []),
              ...(isAdminRole(profile.role) ? [{ href: "/admin", label: "Admin console" }] : []),
            ]}
          />
        }
      />
      <div className="lg:pl-[280px] xl:pl-[300px]">
        <main className="mx-auto w-full min-w-0 max-w-[1400px] px-3 py-5 sm:py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
