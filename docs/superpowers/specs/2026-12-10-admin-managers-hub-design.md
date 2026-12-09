# Admin Managers hub â€” design

## Intent
Admins open Managers to: see/add managers, see sales / cards sold / payments (all managers or one, for a date range),
approve cash, see paid & invoiced orders, see card inventory and customers (all or one), and set payroll (all or one).
Today this is split between `/admin/managers`, `/admin/payroll` and the separate manager app (`/manager*`), which
throws admins out of the admin panel with a different sidebar. Goal: every one of those tasks inside the admin panel,
under one Managers area, with one filter that carries across.

## Goals
- One sidebar entry "Managers" â†’ tabs: **Overview Â· Payments Â· Cards Â· Customers Â· Payroll**.
- Shared filter bar on every tab: **Manager** (All / one) and **Date range** (presets: This month, Last month, Last 30 days, Custom). Stored in URL (`?m=&from=&to=`), kept when switching tabs.
- Overview: KPIs (Sales, Cards sold, Cash waiting, Paid) for the filter + manager table; clicking a row sets `m`.
- "+ Add manager" in the header (drawer/modal), not a permanent form on the page.
- Admin never lands in `/manager*` from admin screens.
- Mobile: tabs scroll horizontally, filter collapses to two compact selects, tables become cards.

## Non-goals
- Changing the manager's own app (`/manager` for role=manager) beyond extracting shared pieces.
- New payroll rules or new data; only placement and filtering.

## Anti-goals
- Duplicate queries/UI that drift from the manager app's versions.
- Filters that reset when you switch tabs.

## Approaches (picked: A)
- **A. Managers hub with shared filter bar + tabs inside admin (picked)** â€” everything in one place, filter in URL, reuse existing manager screens.
- B. List page + per-manager detail page â€” clearer single manager, but all/one views built twice.
- C. Keep separate manager app, fix links â€” cheapest, keeps the two-app confusion.

## Design
Routes: `/admin/managers` (Overview), `/admin/managers/payments`, `/admin/managers/cards`, `/admin/managers/customers`,
`/admin/managers/payroll`; `/admin/payroll` redirects to the new payroll route (keeps old links). Shared
`src/app/admin/managers/layout.tsx` renders header, filter bar, tabs.
Data/UI reuse: extract the body of `src/app/manager/{page,cards/page,customers/page}.tsx` into server components
taking `{ managerId, from, to }`; both the manager app and the admin hub render them. Payments tab = cash waiting
(with approve buttons) + paid & invoiced list. Payroll tab: month from the date filter's start month; "All" or the
selected manager.
Date range: new â€” applies to orders (sales, payments, cards sold by paid_at), and customers (created_at). Card
inventory ignores dates (shows current stock) â€” labelled so.
Sidebar: "Managers" stays under People with `matches` for all sub-routes; the old manager-app footer link stays removed.

## Builder's calls (mine, correctable)
- Default range: All time (changed 2026-12-10 at user request); presets This month, Last month, Last 30 days, Custom (IST). Cash waiting ignores the date range (anything waiting must be visible).
- Points-per-card note shown only to superadmin, as today.
- Admin-only links that pointed to `/manager?m=` are rewritten to `/admin/managers/payments?m=`.
