import { PublicProfile } from "@/components/profile/public-profile";
import { fetchProfileByUsername } from "@/lib/data";
import { getSessionProfile } from "@/lib/auth";
import { recordViewerAsLead } from "@/lib/leads";
import { hasPaidAccess } from "@/lib/access";
import { isAdminRole } from "@/lib/roles";
import { RESERVED_USERNAMES as RESERVED } from "@/lib/utils";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";


type Props = { params: Promise<{ username: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params;
  if (RESERVED.has(username.toLowerCase())) return {};
  const profile = await fetchProfileByUsername(username);
  if (!profile) return { title: "Profile not found" };
  return {
    title: `${profile.full_name} · @${profile.username}`,
    description: profile.designation || profile.bio,
    openGraph: {
      title: profile.full_name,
      description: profile.designation,
      images: profile.avatar_url ? [profile.avatar_url] : undefined,
    },
  };
}

export default async function UsernameProfilePage({ params }: Props) {
  const { username } = await params;
  if (RESERVED.has(username.toLowerCase())) notFound();

  const profile = await fetchProfileByUsername(username);
  if (!profile) notFound();
  const viewer = await getSessionProfile().catch(() => null);
  const live = await hasPaidAccess(profile);
  // Hidden profiles (trial over / unpaid) are 404 for the public, but admins can still preview them.
  if (!live) {
    if (!viewer || !isAdminRole(viewer.role)) notFound();
    return (
      <>
        <div className="sticky top-0 z-50 bg-orange-100 px-4 py-2 text-center text-sm font-semibold text-orange-900">
          Admin preview: this profile is not public (free trial ended or card not paid).
        </div>
        <PublicProfile profile={profile} />
      </>
    );
  }

  // Signed-in visitors land in the owner's Contacts automatically.
  await recordViewerAsLead(profile.user_id, viewer).catch(() => undefined);
  // Visitors get the contact file automatically; the owner viewing their own page doesn't.
  return <PublicProfile profile={profile} autoSaveContact={viewer?.user_id !== profile.user_id} />;
}
