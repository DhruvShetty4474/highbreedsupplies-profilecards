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
## Open suggestions
- Make sure /terms page actually contains the refund policy text; /refund page still exists
- Apply same visual pass to manager + customer dashboards
- No visual (browser) pass done yet on mobile pages; verify tables/reports at 320px
- next lint deprecated -> migrate to ESLint CLI
- npm audit reports vulnerabilities; review
