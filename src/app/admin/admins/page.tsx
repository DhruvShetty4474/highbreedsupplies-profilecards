import { eq } from "drizzle-orm";
import { AdminsManager } from "@/components/admin/admins-manager";
import { getDb, schema } from "@/db";
import { requireSuperAdminPage } from "@/lib/auth";
import { PageHeader } from "@/components/admin/page-header";

export const metadata = { title: "Admins" };

/** Super admin only. Admins themselves can't see or reach this page. */
export default async function AdminsPage() {
  await requireSuperAdminPage();
  const admins = await getDb()
    .select({
      user_id: schema.profiles.user_id,
      full_name: schema.profiles.full_name,
      email: schema.user.email,
    })
    .from(schema.profiles)
    .innerJoin(schema.user, eq(schema.user.id, schema.profiles.user_id))
    .where(eq(schema.profiles.role, "admin"));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Admins"
        sub="Only you can see this page. Admins run everything else in the console, but they can't create or remove admins, and they never see your account."
      />
      <AdminsManager admins={admins} />
    </div>
  );
}
