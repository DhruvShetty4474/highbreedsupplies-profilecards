import { desc, inArray } from "drizzle-orm";
import { requireAdminPage } from "@/lib/auth";
import { getDb, schema } from "@/db";
import { avatarHue, initials } from "@/lib/utils";
import { CreateCustomerDialog } from "@/components/admin/create-customer-form";
import { CustomerList, type CustomerRow } from "@/components/admin/customer-list";
import { PageHeader } from "@/components/admin/page-header";

export const metadata = { title: "Customers" };

export default async function AdminCustomersPage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  await requireAdminPage();
  const sp = await searchParams;
  const p = schema.profiles;
  // One query (was 2 per customer): the counters live on the profile row.
  const profiles = await getDb()
    .select({
      user_id: p.user_id,
      full_name: p.full_name,
      username: p.username,
      avatar_url: p.avatar_url,
      role: p.role,
      deleted_at: p.deleted_at,
      views: p.stat_reaches,
      shares: p.stat_shares,
      saves: p.stat_contact_saves,
    })
    .from(p)
    .where(inArray(p.role, ["client", "manager"]))
    .orderBy(desc(p.created_at));

  const rows: CustomerRow[] = profiles.map((x) => {
    const name = x.full_name || x.username;
    return {
      user_id: x.user_id,
      name,
      username: x.username,
      avatar_url: x.avatar_url,
      hue: avatarHue(name),
      initials: initials(name),
      manager: x.role === "manager",
      deactivated: Boolean(x.deleted_at),
      views: x.views,
      shares: x.shares,
      saves: x.saves,
    };
  });
  const managers = rows.filter((r) => r.manager).length;
  const off = rows.filter((r) => r.deactivated).length;
  const people = rows.length - managers;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Customers"
        sub={
          <>
            {people} {people === 1 ? "customer" : "customers"} · {managers} {managers === 1 ? "manager" : "managers"}
            {off ? ` · ${off} deactivated` : ""}. Open a name to edit their page.
          </>
        }
      >
        <CreateCustomerDialog openOnLoad={sp.new === "1"} />
      </PageHeader>
      <div className="animate-fade-up [animation-delay:60ms]">
        <CustomerList rows={rows} />
      </div>
    </div>
  );
}
