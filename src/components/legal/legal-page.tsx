import Link from "next/link";
import type { ReactNode } from "react";
import { getDb } from "@/db";
import { getSettings } from "@/lib/settings";
import { SITE_NAME, SUPPORT_EMAIL, SUPPORT_PHONE } from "@/lib/utils";

export type Business = { name: string; email: string; phone: string; address: string; gstin: string };

export async function getBusiness(): Promise<Business> {
  const s = await getSettings(getDb()).catch(() => null);
  return {
    name: s?.seller_name || "HIGHBREED SUPPLIES",
    email: s?.seller_email || SUPPORT_EMAIL,
    phone: s?.seller_phone || "",
    address: s?.seller_address || "",
    gstin: s?.seller_gstin || "",
  };
}

/** Shared shell for the public policy pages (privacy, terms, refund). */
export function LegalPage({
  title,
  updated,
  business,
  children,
  after,
}: {
  title: string;
  updated: string;
  business: Business;
  children: ReactNode;
  /** Wider content shown below the policy (e.g. plans). */
  after?: ReactNode;
}) {
  return (
    <main className="min-h-dvh bg-hb-mesh px-3 py-6 sm:px-4 sm:py-10">
      <article className="mx-auto max-w-2xl rounded-[28px] border border-white/70 bg-white/95 p-5 shadow-soft sm:p-10">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-hb-leaf">{business.name}</p>
        <h1 className="mt-2 font-display text-3xl text-hb-ink sm:text-4xl">{title}</h1>
        <p className="mt-1 text-xs text-hb-leaf">Last updated: {updated}</p>
        <div className="mt-6 space-y-4 text-sm leading-relaxed text-hb-forest [&_h2]:mt-6 [&_h2]:font-display [&_h2]:text-xl [&_h2]:text-hb-ink [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5">
          {children}
          <h2>Contact &amp; Grievance Officer</h2>
          <p>
            In accordance with the Information Technology Act, 2000 and Consumer Protection
            (E-Commerce) Rules, 2020, if you have any questions or grievances, you may contact us at:
          </p>
          <ul>
            <li>Website: {SITE_NAME}</li>
            <li>
              Email: <a className="text-hb-action underline" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
            </li>
            <li>Contact: <a className="text-hb-action underline" href={`tel:${SUPPORT_PHONE.replace(/\s/g, "")}`}>{SUPPORT_PHONE}</a></li>
          </ul>
        </div>
        <nav className="mt-8 flex flex-wrap gap-4 border-t border-hb-sand pt-4 text-xs font-semibold text-hb-action">
          <Link href="/privacy">Privacy policy</Link>
          <Link href="/terms">Terms &amp; conditions</Link>
          <Link href="/refund">Refund policy</Link>
          <Link href="/contact">Contact us</Link>
          <Link href="/login">Sign in</Link>
        </nav>
        <p className="mt-4 text-[11px] text-hb-leaf">All rights reserved under HIGHBREED SUPPLIES.</p>
      </article>
      {after ? <div className="mx-auto mt-8 max-w-5xl">{after}</div> : null}
    </main>
  );
}
