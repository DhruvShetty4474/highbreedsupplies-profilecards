# Admin Managers Hub Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Put every manager task (list, add, sales, payments, cards, customers, payroll) inside the admin panel under one Managers area with a shared Manager + Date range filter, and make navigation feel fast.

**Architecture:** `src/app/admin/managers/layout.tsx` renders header, filter bar and tabs; each tab is a route under `/admin/managers/*` reading `?m=&from=&to=`. The bodies of the existing `/manager*` pages are extracted into server "view" components used by both the manager app and the admin hub. A pure `parseRange` helper owns date logic.

**Tech Stack:** Next.js 15 App Router on Cloudflare (OpenNext), D1 + drizzle, Tailwind, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-10-admin-managers-hub-design.md`

## Global Constraints
- Default range: This month (IST). Presets: `this-month`, `last-month`, `30d`, `custom`.
- Cash waiting ignores the date range. Card inventory ignores the date range (labelled "Current stock").
- Payroll month = month of range start.
- Admin screens never link to `/manager*`. `/admin/payroll` redirects to `/admin/managers/payroll` (query kept).
- Manager app (`/manager*`, role=manager) keeps current behaviour.
- `prefers-reduced-motion` respected; mobile: tabs scroll horizontally, tables → cards under `sm`.

## Review Focus
1. Invalid `from`/`to` in URL (garbage, from > to) → falls back to This month, no crash.
2. `m=none` (orders with no manager) works on every tab.
3. Switching tabs keeps `m`, `from`, `to`.
4. A manager (non-admin) opening `/admin/managers*` is redirected (existing `requireAdminPage`).
5. Range boundaries are IST: an order paid 00:30 IST on the 1st counts in that month.

---

### Task 1: Speed — dedupe auth per request + loading states

**Files:**
- Modify: `src/lib/auth.ts` (wrap `getSessionProfile` in React `cache`)
- Modify: `src/app/manager/page.tsx`, `src/app/manager/cards/page.tsx` (drop per-GET `releaseExpiredReservations`; call it from the cron/scheduled path or the order flow only — keep it where reservations are read for writes)
- Create: `src/app/admin/loading.tsx`, `src/app/manager/loading.tsx` (skeleton matching page header + 4 blocks)

- [ ] Step 1: `export const getSessionProfile = cache(async (): Promise<Profile | null> => …)` (`import { cache } from "react"`). Layout + page now share one session + profile lookup.
- [ ] Step 2: Check where `releaseExpiredReservations` is still needed (`grep -rn releaseExpiredReservations src`); keep it in write paths (checkout/assign) so expired reservations are freed before reuse; remove from GET pages.
- [ ] Step 3: Add loading skeletons (`animate-pulse` blocks, same outer spacing → no layout shift).
- [ ] Step 4: `npx vitest run` → all pass; `npm run typecheck` → clean.
- [ ] Step 5: Commit `perf: one session lookup per request, skeletons, no writes on page views`.

### Task 2: Date range helper

**Files:**
- Create: `src/lib/date-range.ts`
- Test: `tests/date-range.test.ts`

**Interfaces — Produces:** `type Range = { from: string; to: string; preset: "this-month"|"last-month"|"30d"|"custom"; label: string }` (ISO UTC instants, `to` exclusive); `parseRange(q: { from?: string; to?: string; r?: string }, now?: Date): Range`; `rangeMonth(r: Range): string` ("YYYY-MM", IST).

- [ ] Step 1: Tests: default → this-month IST start (e.g. now=2026-12-10T10:00Z → from `2026-11-30T18:30:00.000Z`); `r=last-month`; `r=30d`; custom `from=2026-12-01&to=2026-12-05` → `to` = start of 06 Dec IST; garbage / from>to → this-month; `rangeMonth` → "2026-12".
- [ ] Step 2: Run → FAIL. Step 3: implement (reuse `istMonthStart` logic from `src/lib/orders.ts:451`). Step 4: PASS. Step 5: commit.

### Task 3: Order query takes a range

**Files:** Modify `src/lib/orders.ts:273` · Test: `tests/payments.test.ts` (add case)

**Interfaces — Produces:** `fetchOrdersForManager(db, managerId: string | null, range?: { from: string; to: string })` — when given, PAID orders limited to `paid_at` in [from,to); PENDING orders always returned.

- [ ] Test: two PAID orders (inside/outside range) + one old PENDING CASH → returns inside PAID + PENDING. Fail → implement with `or(eq(status,'PENDING'), and(gte(paid_at,from), lt(paid_at,to)))` → pass → commit.

### Task 4: Extract shared views

**Files:**
- Create: `src/components/manager/payments-view.tsx` (`ManagerPaymentsView({ admin: boolean; managerId: string | null; range?: Range; showStats?: boolean })`)
- Create: `src/components/manager/cards-view.tsx` (`ManagerCardsView({ admin; managerId })`)
- Create: `src/components/manager/customers-view.tsx` (`ManagerCustomersView({ admin; managerId; range?: Range })`, range filters `profiles.created_at`)
- Modify: `src/app/manager/page.tsx`, `cards/page.tsx`, `customers/page.tsx` → thin wrappers (header + view)

- [ ] Move bodies unchanged except params; manager app renders identical output (manual check at `/manager` as manager). `npx vitest run` pass; typecheck; commit.

### Task 5: Hub shell (layout, filter, tabs, add-manager dialog)

**Files:**
- Create: `src/app/admin/managers/layout.tsx` — `requireAdminPage`, fetch managers, render header ("Managers" + "+ Add manager"), `<HubFilter>`, `<HubTabs>`, children
- Create: `src/components/admin/hub-filter.tsx` (client: manager select incl. "All"/"No manager"; preset select; custom → two `type=date` inputs + Apply; writes `m,r,from,to` via `router.replace`, `scroll:false`)
- Create: `src/components/admin/hub-tabs.tsx` (client: Overview/Payments/Cards/Customers/Payroll, keeps current query string, `aria-current`, horizontal scroll on mobile)
- Create: `src/components/admin/add-manager-dialog.tsx` (native `<dialog>` wrapping existing `AddManagerForm`)
- Delete: `src/components/admin/manager-tabs.tsx` (replaced)

- [ ] Typecheck/lint; commit.

### Task 6: Tab pages

**Files:**
- Modify: `src/app/admin/managers/page.tsx` → Overview: KPIs (Sales, Cards sold, Cash waiting, Paid count) for `m`+range, existing manager table (rows link to `?m=<id>` keeping range; Payments/Customers links → hub tabs). Remove inline create form + old "All payments/customers" buttons.
- Create: `src/app/admin/managers/{payments,cards,customers}/page.tsx` → render the Task 4 views with `admin`, `m`, `parseRange(searchParams)`; Cards shows "Current stock" note.
- Create: `src/app/admin/managers/payroll/page.tsx` (moved from `src/app/admin/payroll/page.tsx`; month from `rangeMonth`, rows filtered to `m` when set; Excel link passes month).
- Replace `src/app/admin/payroll/page.tsx` with `redirect("/admin/managers/payroll" + query)`.
- `grep -rn '"/manager' src/app/admin src/components/admin` → no matches.

- [ ] Typecheck, lint, full tests; commit.

### Task 7: Verify + release

- [ ] Browser check 375 / 768 / 1280 / 1440: every tab, filter persists across tabs, `m=none`, bad dates.
- [ ] Update `docs/web-context.md`.
- [ ] `npm run release` (typecheck, lint, tests, migrations, deploy, smoke test). Report output.
