import { and, count, desc, inArray, isNull } from "drizzle-orm";
import { headers } from "next/headers";
import { ShareList, type ShareRow } from "@/components/share/share-list";
import { getDb, schema } from "@/db";
import { requireAdminPage } from "@/lib/auth";
import { publicProfileUrl } from "@/lib/share-prefs";
import { appUrl, avatarHue, initials } from "@/lib/utils";

export const metadata = { title: "Share pages" };

export default async function AdminSharePagesPage() {
  await requireAdminPage();
  const db = getDb();
  const p = schema.profiles;
  // Two queries total (was 2 per person). Customers and managers both have public pages.
  const [profiles, leadRows] = await Promise.all([
    db
      .select({
        user_id: p.user_id,
        full_name: p.full_name,
        username: p.username,
        avatar_url: p.avatar_url,
        role: p.role,
        views: p.stat_reaches,
        shares: p.stat_shares,
        saves: p.stat_contact_saves,
      })
      .from(p)
      .where(and(inArray(p.role, ["client", "manager"]), isNull(p.deleted_at)))
      .orderBy(desc(p.created_at)),
    db.select({ id: schema.leads.cardholder_user_id, n: count() }).from(schema.leads).groupBy(schema.leads.cardholder_user_id),
  ]);
  const leads = new Map(leadRows.map((r) => [r.id, r.n]));

  const h = await headers();
  const host = h.get("x-forwarded-host") || h.get("host");
  const proto = h.get("x-forwarded-proto") || "https";
  const origin = host ? `${proto}://${host}` : appUrl();

  const rows: ShareRow[] = profiles.map((x) => {
    const name = x.full_name || x.username;
    return {
      user_id: x.user_id,
      name,
      username: x.username,
      avatar_url: x.avatar_url,
      manager: x.role === "manager",
      hue: avatarHue(name),
      initials: initials(name),
      url: publicProfileUrl(x.username, origin),
      views: x.views,
      shares: x.shares,
      saves: x.saves,
      leads: leads.get(x.user_id) ?? 0,
    };
  });
  const total = (k: "views" | "leads") => rows.reduce((a, r) => a + r[k], 0);

  return (
    <div className="space-y-5">
      <header className="animate-fade-up">
        <h1 className="font-display text-[1.375rem] leading-tight text-hb-ink sm:text-[1.75rem]">Share pages</h1>
        <p className="mt-1 text-sm text-stone-500">
          {rows.length} {rows.length === 1 ? "page" : "pages"} · {total("views").toLocaleString("en-IN")} views ·{" "}
          {total("leads").toLocaleString("en-IN")} leads. Copy a link, open a page, or open its QR code and share settings.
        </p>
      </header>
      <div className="animate-fade-up [animation-delay:60ms]">
        <ShareList rows={rows} />
      </div>
    </div>
  );
}
