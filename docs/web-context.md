# Web context (highbreed profile cards)
## Stack
- Next.js 15 App Router on Cloudflare (OpenNext, D1, R2), Tailwind, framer-motion, lucide, better-auth, drizzle
- Layouts: src/app/{admin,manager,dashboard}/layout.tsx share src/components/layout/saas-sidebar.tsx
## Done 2026-12-08
- Sidebar: compact single-line items, optional `section` group headings, scrollable nav, footer shrink-0, descriptions -> title tooltip, aria-current
- Admin nav grouped: People / Cards / Finance / System
- fflate was missing from node_modules (npm install fixed typecheck/tests/build)
## Open suggestions
- No visual (browser) pass done yet on mobile pages; verify tables/reports at 320px
- next lint deprecated -> migrate to ESLint CLI
- npm audit reports vulnerabilities; review
