# Web context (highbreed profile cards)
## Stack
- Next.js 15 App Router on Cloudflare (OpenNext, D1, R2), Tailwind, framer-motion, lucide, better-auth, drizzle
- Layouts: src/app/{admin,manager,dashboard}/layout.tsx share src/components/layout/saas-sidebar.tsx
## Done 2026-12-08
- Sidebar: compact single-line items, optional `section` group headings, scrollable nav, footer shrink-0, descriptions -> title tooltip, aria-current
- Admin nav grouped: People / Cards / Finance / System
- fflate was missing from node_modules (npm install fixed typecheck/tests/build)
## Done 2026-12-09 (admin overview + sidebar)
- /admin redesigned: date + first name, pending-requests banner, clickable stat cards with count-up (CountUp) + active % bar, quick actions (6, no duplicates, dropped hardcoded "Test claim") beside recent customers on lg+
- Sidebar: no subtitle, footer = initials + name + sign out (no duplicate "Administrator"), legal = Privacy · Terms · Contact (refund folded into terms), drawer slide/fade, SidebarItem.matches
- Payroll moved under Managers: ManagerTabs on /admin/managers and /admin/payroll; Finance section removed (Reports under Cards)
- globals.css: hb-grow/hb-slide/hb-fade + prefers-reduced-motion
## Done 2026-12-10 (Managers hub + speed)
- /admin/managers is a hub: layout (header + Add manager <dialog> + HubFilter + HubTabs) with tabs Overview/Payments/Cards/Customers/Payroll; filter in URL (?m=&r=&from=&to=), parseRange in src/lib/date-range.ts (IST)
- Shared server views: src/components/manager/{payments,cards,customers}-view.tsx used by /manager* and hub; admins visiting /manager* are redirected to the hub
- /admin/payroll redirects to /admin/managers/payroll (month → custom range)
- getSessionProfile wrapped in React cache(); loading.tsx skeletons for /admin and /manager
- Tests: run vitest from PowerShell; under Git Bash it intermittently fails with "failed to find the runner"
## Done 2026-12-10 (Overview v3)
- /admin: header w/ 2 create buttons (2-col on phones), Cards panel w/ segmented bar, Customers + "Sales · <month>" tiles (side by side on phones, stacked on lg), "Needs attention" list (cash to approve, code requests, customers without manager, unprogrammed cards; "All clear" when empty), quick actions + 5 newest customers (limit 5 query, no full profile scan)
- Dotted QR restored (ZXing 8/8 at 200-2048 px); jsQR is too strict to judge QR designs
## Done 2026-12-10 (Overview v4)
- Desktop 2 cols: left = Needs attention + Card pipeline (created/programmed/assigned/active bars) + Managers mini table; right = 8 newest customers stretched to column height. (30-day chart removed: too sparse with real data, user disliked it.) Shortcuts only < lg (sidebar hidden there)
- Secondary text neutral (stone-500), chevrons stone-400, ₹ without paise, no tiny Active bar, smaller phone greeting
- Design tools named by user (hallmark, astryx, hairline, 21st, unslop) are NOT installed on this machine
## Done 2026-12-10 (Share pages)
- /admin/share: 2 queries instead of 2 per person; customers + managers (Manager tag); search; per-row copy link / open page / QR & tools; views, shares, saved, leads columns (md+), compact line on phones
- /admin/share/[userId] now accepts managers (was 404)
## Done 2026-12-10 (remaining admin screens polish; Managers hub untouched)
- Shared `src/components/admin/page-header.tsx`: PageHeader, SectionTitle, NumberStrip, btnPrimary/btnSecondary. Use these on any new admin page.
- Customers: searchable list (customer-list.tsx), create form moved into a dialog (`?new=1` opens it; Overview "+ Customer" uses it), 1 query instead of 2 per customer.
- Cards / NFC / Requests / Reports / Settings / Admins: no uppercase eyebrows, stone-500 secondary text, rounded-xl hairline boxes, status = dot + label, segmented filters, report tabs (underline, like hub tabs). NFC picker got a search box.
- Contrast fixes: no gold text or white-on-gold buttons (Activate is deep green). `.hb-menu` = dropdown entrance animation (reduced-motion safe).
- Not changed on purpose: ui/Input + ui/Button (shared with customer app, still rounded-2xl), SharePagePanel, AccountSecurity layout.

## Open suggestions
- Make sure /terms page actually contains the refund policy text; /refund page still exists
- Apply same visual pass to manager + customer dashboards
- No visual (browser) pass done yet on mobile pages; verify tables/reports at 320px
- next lint deprecated -> migrate to ESLint CLI
- npm audit reports vulnerabilities; review

- 2026-12-10 Overview v5: title 'Overview' + date (no greeting), pipeline Created -> Assigned -> Chip programmed -> Active, Newest customers = clients only with views/shares + avatar, shared btnPrimary/btnSecondary.
- 2026-12-10 Settings grouped (Pricing / Invoice / Managers & codes / Stock / Terms, sticky Save); AccountSecurity has a flat prop for admin. Report names + headers follow the client's spec exactly. liveActivationCode: no expiry recorded = hidden (HB000001/2 were legacy); tables hide a code client-side once it expires.

## Done 2026-12-10 (customer, manager, auth, activation polish)
- PageHeader/SectionTitle/btn styles moved to `src/components/ui/page-header.tsx` (admin/page-header re-exports). Use on every panel page.
- Customer dashboard: Overview/Contacts/My card/Account/Help use the admin conventions (number strip, quiet lists, no eyebrows, stone-500 text, no gold text). AccountSecurity `flat` used there too.
- Profile editor: compact header (h2 "Profile" when opened by an admin), deep-green Shown/Hidden toggle, labelled icon buttons, preview panel without gold glow.
- Customer + manager sidebars use `components/layout/sidebar-account.tsx` (initials, name, sign out, panel links); subtitles removed like admin.
- Manager pages: only the headers/shell changed. payments/cards/customers views are shared with the admin Managers hub and were left as approved.
- Auth, activation, card scan, invoice: gold links -> forest, leaf text -> stone-500, no eyebrows, 2xl max radius. Gold CTA buttons (dark text) kept.
- Visitor view (public profile): deliberately light touch: section headings sentence case, one gold link fixed. Glass cards, gold icons and green text kept.

- 2026-12-11 Profile editor: sections Your details > Photos > What shows (switches) > Content > Social links; sticky save bar. Phone preview has a status bar + slimmer bezel. Help: one policy open at a time (details name + OpenFromHash fallback). Share page uses brandedQrSvg(url) without card tag.
- 2026-12-11 Profile editor: header spans both columns so preview aligns with first section; compact h-10 rounded-lg fields scoped to editor (16px on mobile); save bar aligned; Help 'Contact us' row removed.
- 2026-12-11 Login: brand panel = headline + CSS HighCard object (no feature pills/slop copy); form compact h-11 fields, duplicate register line removed.
- 2026-12-11 Login HighCard is CSS 3D (highcard-3d.tsx: float + pointer tilt, reduced-motion safe); copy no longer mentions admins. Customer Overview shows 'Manager dashboard' for managers. Added app/dashboard/loading.tsx (instant click feedback + lets Next prefetch). Perf: TTFB ~0.6-1s from EU; worker smart-placed in SIN next to D1.
