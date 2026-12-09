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
## Open suggestions
- Make sure /terms page actually contains the refund policy text; /refund page still exists
- Apply same visual pass to manager + customer dashboards
- No visual (browser) pass done yet on mobile pages; verify tables/reports at 320px
- next lint deprecated -> migrate to ESLint CLI
- npm audit reports vulnerabilities; review
