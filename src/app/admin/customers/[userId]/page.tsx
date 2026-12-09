import { requireAdminPage } from "@/lib/auth";
import { ProfileWorkbench } from "@/components/dashboard/profile-workbench";
import { fetchProfileByIdForAdmin } from "@/lib/data";
import { appUrl } from "@/lib/utils";
import Link from "next/link";
import { CustomerStatusButton } from "@/components/admin/customer-actions";
import { isAdminRole } from "@/lib/roles";
import { notFound } from "next/navigation";
import { ChevronLeft, ExternalLink, Share2 } from "lucide-react";
import { btnPrimary, btnSecondary } from "@/components/admin/page-header";

export const metadata = { title: "Edit customer" };

type Props = { params: Promise<{ userId: string }> };

export default async function AdminEditCustomerPage({ params }: Props) {
  await requireAdminPage();
  const { userId } = await params;
  const profile = await fetchProfileByIdForAdmin(userId);
  if (!profile || isAdminRole(profile.role)) notFound();

  return (
    <div className="space-y-5">
      <div className="animate-fade-up">
        <Link
          href="/admin/customers"
          className="hb-focus inline-flex items-center gap-1 rounded text-sm font-medium text-stone-500 transition-colors hover:text-hb-ink"
        >
          <ChevronLeft className="h-4 w-4" /> Customers
        </Link>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <h1 className="truncate font-display text-[1.375rem] leading-tight text-hb-ink sm:text-[1.75rem]">
              {profile.full_name || profile.username}
            </h1>
            <p className="mt-1 text-sm text-stone-500">
              @{profile.username}
              {profile.deactivated ? " · deactivated" : ""} · the preview shows what visitors see before you save
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <CustomerStatusButton
              userId={profile.user_id}
              name={profile.full_name || profile.username}
              deactivated={profile.deactivated}
            />
            <a href={`/${profile.username}`} target="_blank" rel="noreferrer" className={btnSecondary}>
              <ExternalLink className="h-4 w-4" /> Visitor view
            </a>
            <Link href={`/admin/share/${profile.user_id}`} className={btnPrimary}>
              <Share2 className="h-4 w-4" /> Share
            </Link>
          </div>
        </div>
      </div>
      <ProfileWorkbench
        profile={profile}
        publicUrl={`${appUrl()}/${profile.username}`}
        adminUserId={profile.user_id}
      />
    </div>
  );
}
