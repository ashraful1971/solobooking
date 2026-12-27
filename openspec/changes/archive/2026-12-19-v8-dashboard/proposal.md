## Why

The Dashboard is the first screen the owner sees, and it is the screen furthest from Coast V8.
Today it is four all-time stat cards, a ten-row "Upcoming Bookings" table, a dark shortcode card
and a tip (`ui/src/features/dashboard/index.tsx`, 336 lines, mostly inline styles). V8 replaces it
with a day-oriented screen: a greeting with the day's load, an "Up next" hero with a live
countdown, a "Later today" agenda that shows free time between sessions, a month calendar, a
"Needs attention" list, period statistics and a guided "Play my day" preview
(`docs/redesign/V8-AUDIT.md` §2).

The current `GET /dashboard` cannot feed it: ten upcoming rows and seven fixed days of trends,
no owner name, no business-local "now", no in-progress session, no per-booking buffer or
payment, no calendar month independent of the list, no statistics for a chosen period, and
`trends()` aggregation that is not reusable for arbitrary ranges. The "Pending" semantics also
differ from the concept (roadmap decision D1).

## What Changes

- **Backend** (Laravel-style, on C2's query layer): `GET /dashboard` becomes the day summary
  (business-local `now`/`today`, owner, today's bookings, upcoming bookings, needs-attention
  list + total; `setup` leaves the payload per `docs/redesign/CONTRACTS.md`). New `GET /dashboard/calendar` (month grid
  counts + booking hours per day), `GET /dashboard/day` (one day's bookings) and
  `GET /dashboard/statistics` (new bookings and money received for a chosen period, zero-filled
  per day). New model scopes (`Booking::startingIn/startingFrom/createdIn/notExpired/needsAttention`,
  `Payment::cashPending/receivedIn` + `completedAt()/keptAmount()`), a `BusinessHours` service
  (weekly hours + custom hours − time off per day) and a `last_month` preset in `Support\Period`.
  **BREAKING (admin REST only)**: `total_bookings`, `approved_bookings`, `pending_bookings`,
  `total_revenue`, `trends`, `setup` and the 10-row `upcoming_bookings` shape leave `GET /dashboard`.
- **UI** (`ui/src/features/dashboard/`, feature-scoped): greeting header with `DateTile` and
  live summary; a header action slot for C4's `BookingLinkTools` (Copy booking link split button);
  New booking (existing `NewBookingDrawer`, swapped for C6's shared editor later); up-next hero (countdown, "In progress", no
  upcoming); Later-today agenda with buffer-aware open-gap rows; month calendar (week start from
  settings, booking dots, closed days, Today/prev/next, booking hours + Edit); Needs attention
  panel with the "All caught up" resolved state; statistics strip (period menu, custom dates,
  bars + receipts sparkline, breakdown dialog); Play-my-day dialog; skeleton, error + retry;
  layout-preference rows (statistics, section icons, coastal, reduce motion) via C1's
  `LayoutPreferencesMenu`; business-clock hook (minute boundary, visibility, local midnight).
  Pure logic in `lib/` with Jest tests. The page renders the established layout only; C4's `SetupGate` wraps it (design D9).
- **Removed**: `StatCard`, `Sparkline` molecules, `UpcomingBookings`, `TodaySchedule`, the dark
  shortcode card, the "Tip" card, and the dashboard's use of `SetupChecklist` (C4 replaces it with
  `SetupGate`/setup hero and deletes the orphaned file).
- **Tests**: PHP integration for every endpoint (auth, filters before limits, totals, DST),
  PHPUnit for `Period::last_month`, Jest for every `lib/` module, Playwright journeys, updated
  existing e2e specs (`admin-mobile`, `admin-new-booking-paid`, `admin-get-started`), and C1
  harness pairs for the dashboard states.

V8 references implemented: `index.html` (dashboard), `preview.js`, `motion.js`, `motion.css`,
`statistics.js`, `style.css` (dashboard rules), `admin.js` (loading/retry panel, setup-warning
seam only), `dashboard.png`, `day-preview.png`, `loading.png`, `retry-load.png`; `index2.html`
for the loading/error/quiet states.

## Non-goals

- Setup/onboarding states, the "setup incomplete" warning bar, publish confirmation, the booking
  page manager, embed instructions, first-booking / quiet-day / new-owner dashboards **and the
  Copy booking link button with its chevron and clipboard fallback** (all C4 `v8-onboarding`:
  `GET /setup`, `SetupGate`, `BookingLinkTools`). C3 reserves the slots (design D9).
- Redesigning the New booking drawer, booking details drawer, slot picker (C6) or Payments (C8)
  and Bookings/Settings filters (C6/C9). C3 only links to them (design D10).
- The plugin top-bar variant (roadmap D5) and statistics-in-header placement.
- A manual "Confirm booking" action or approval queue (roadmap D1).
- Streaming/real-time updates: the dashboard refetches on focus, mutation and minute/midnight
  boundaries only.
- Sparkline/period components for other screens (C8 may promote them to `ui/src/components`).

## Impact

- **PHP**: `DashboardService` (rewritten), `DashboardController` (+3 actions), `routes/api.php`
  (+3 GET routes in the admin group), `App/Services/BusinessHours` (new), scopes on
  `Booking` and `Payment`, `Support\Period` (`last_month`). No new dependencies.
- **UI**: `ui/src/features/dashboard/**` rewritten (`SetupChecklist.tsx`/`setup.ts` stay on disk, unused, until C4 deletes them); `lib/queryKeys.ts` (dashboard sub-keys);
  `types/api.ts` (dashboard types); `config/routes.tsx` unchanged; `StatCard`, `Sparkline` deleted; new atom `Glints` in
  `components/atoms` (shared by hero and tour).
- **Tests**: `tests/Integration/{DashboardTest,DashboardCalendarTest,DashboardStatisticsTest,
  BusinessHoursTest}.php`, `tests/Unit/PeriodTest.php` (+ `last_month`), Jest
  `features/dashboard/lib/*.test.ts`, `tests/e2e/admin-dashboard.spec.ts` (new), edits to
  `admin-mobile` and `admin-new-booking-paid`, and `admin-get-started.spec.ts` + the dashboard
  half of `SetupChecklistTest` parked (`test.fixme`/skipped, owner C4) because the checklist leaves the dashboard, `tests/visual/pairs.ts` entries.
- **Migrations / uninstall**: none. No new tables, options, meta, transients or cron hooks;
  existing `created_at`, `start_utc` indexes cover every query.

## Depends on

- **C1 `v8-design-system`** (implemented): tokens, `AppShell`/`PageLayout`, atoms/molecules/
  organisms named in design.md, `LayoutPreferencesMenu`, motion CSS, fonts, visual harness.
- **C2 `eloquent-query-layer`** (implemented, in review): scopes, `when`, `where_group`,
  `where_range`, `Period`, `Series`. C3 adds one preset (`last_month`) to `Period`.

Cross-change notes (`docs/redesign/CONTRACTS.md`): setup truth is C4's `GET /setup`; C3 and C4
should land back to back because the checklist is not shown on the dashboard in between and the
`admin-dashboard` "Get started checklist" requirement is removed by C4, not here. Booking editor
swaps to C6's `ui/src/shared/booking-editor`; service tint to C5's `tile_color`; receipts use the
current JSON rule until C8's columns.
