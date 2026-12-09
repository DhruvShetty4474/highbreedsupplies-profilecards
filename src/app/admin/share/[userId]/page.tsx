import { requireAdminPage } from "@/lib/auth";
import { SharePagePanel } from "@/components/share/share-page-panel";
import { fetchProfileById } from "@/lib/data";
import { fetchSharePrefs } from "@/lib/data";
import { publicProfileUrl } from "@/lib/share-prefs";
import { appUrl } from "@/lib/utils";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { headers } from "next/headers";
import { notFound } from "next/navigation";

export const metadata = { title: "Share page" };

type Props = { params: Promise<{ userId: string }> };

export default async function AdminShareCustomerPage({ params }: Props) {
  await requireAdminPage();
  const { userId } = await params;
  const profile = await fetchProfileById(userId);
  // Customers and managers both have a public page to share.
  if (!profile || (profile.role !== "client" && profile.role !== "manager")) notFound();

  const h = await headers();
  const host = h.get("x-forwarded-host") || h.get("host");
  const proto = h.get("x-forwarded-proto") || "http";
  const origin = host ? `${proto}://${host}` : appUrl();
  const pageUrl = publicProfileUrl(profile.username, origin);
  const prefs = await fetchSharePrefs(profile.user_id);

  return (
    <div>
      <Link
        href="/admin/share"
        className="hb-focus inline-flex items-center gap-1 rounded text-sm font-medium text-stone-500 transition-colors hover:text-hb-ink"
      >
        <ChevronLeft className="h-4 w-4" /> Share pages
      </Link>
      <div className="mt-4">
        <SharePagePanel
          userId={profile.user_id}
          fullName={profile.full_name}
          username={profile.username}
          pageUrl={pageUrl}
          initialOffline={prefs.offline}
          initialQuickShare={prefs.quick_share}
        />
      </div>
      <p className="mx-auto mt-8 max-w-3xl text-center text-xs text-stone-500">
        Tip: open{" "}
        <Link
          href={`/${profile.username}`}
          target="_blank"
          className="font-semibold text-hb-forest underline underline-offset-4"
        >
          visitor preview
        </Link>{" "}
        to see how others experience this page before sharing.
      </p>
    </div>
  );
}
