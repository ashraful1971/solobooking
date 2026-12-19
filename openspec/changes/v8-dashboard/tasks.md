## 0. Preconditions

- [ ] 0.1 Reconcile with `docs/redesign/CONTRACTS.md`, C1 (implemented), C4/C5/C6 artifacts: confirm seam names (`SetupGate`, `BookingLinkTools`, `useOwnerState`, booking editor) and that nothing here contradicts them → verify: note any rename in `design.md`
- [ ] 0.2 Baseline green: `composer test:integration`, `cd ui && npm run typecheck && npx wp-scripts test-unit-js`, `npx playwright test` → verify: record pre-existing failures

## 1. Backend (PHP)

- [ ] 1.1 `Support\Period`: add preset `last_month` (first → last day of the previous business-local month) → verify: unit test 3.1
- [ ] 1.2 `Booking` scopes: `startingIn( Period )`, `startingFrom( string $utc )`, `createdIn( Period )`, `notExpired()`, `needsAttention( string $nowUtc )` (D4; `@method` docblocks) → verify: tests 3.3, 3.5
- [ ] 1.3 `Payment` scopes `cashPending()`, `receivedIn( Period )` and methods `completedAt(): string`, `keptAmount(): int` (moved unchanged from `DashboardService::trends()` closures) → verify: test 3.4
- [ ] 1.4 `App/Services/BusinessHours::windowsFor( Period ): array` (weekly → open override → merge → minus blocks, `H:i`, `24:00` end) → verify: test 3.6
- [ ] 1.5 `DashboardService` rewrite: `summary( ?DateTimeImmutable $now )`, `calendar( from, to )`, `day( date )`, `statistics( range, from, to, ?now )`; one private `present( Booking )` for `DashboardBooking`; drop `SetupService` dependency and legacy keys; invalid input → `ValidationException` (422) → verify: tests 3.2–3.5
- [ ] 1.6 `DashboardController`: `index`, `calendar`, `day`, `statistics` (validate, call service, return `Response`; no queries) and `routes/api.php` `GET /dashboard/calendar|day|statistics` inside the `AuthMiddleware` group → verify: tests 3.2–3.5 incl. 403
- [ ] 1.7 `composer lint` clean (PHP 7.4 compat: no arrow-fn returning by ref, no `match`); text domain `solo-booking` for new PHP strings → verify: `composer lint`

## 2. UI

### 2a. Foundations
- [ ] 2.1 `types/api.ts`: `DashboardData`, `DashboardBooking`, `AttentionItem`, `CalendarData`, `DayData`, `StatisticsData`, `StatisticsRange`; remove legacy fields; `lib/queryKeys.ts`: `dashboard` prefix + `dashboardSummary`, `dashboardCalendar`, `dashboardDay`, `dashboardStatistics` → verify: `npm run typecheck`
- [ ] 2.2 `features/dashboard/api.ts`: `useDashboard`, `useDashboardCalendar( from, to )`, `useDashboardDay( date, enabled )`, `useDashboardStatistics( range )` (`keepPreviousData` on calendar/statistics); delete `useCreateBookingPage` use (C4 owns publishing) → verify: typecheck
- [ ] 2.3 Pure `lib/`: `clock`, `greeting`, `summary`, `relativeDay`, `hero`, `openGaps`, `agenda`, `calendarGrid`, `period`, `buckets`, `sparkline`, `tour` → verify: Jest 3.8
- [ ] 2.4 Hooks: `useDashboardClock` (minute boundary, visibility/pageshow, midnight invalidation), `useStatisticsRange` (URL ⇄ state, invalid → default), `useDayTransition` (WAAPI, reduced-motion aware), `useTourPlayer` → verify: Jest on hook-free parts; e2e 3.9
- [ ] 2.5 `seams.ts`: `SetupGate`, `BookingLinkTools`, `useOwnerState`, `useBookingEditor` stand-ins with C4/C6 names (design D9) → verify: page compiles without importing `@/shared/setup`
- [ ] 2.6 `components/atoms/Glints` (19 deterministic sparkles from V8 formula, `shining` prop, `aria-hidden`, CSS in `design-system/motion.css`) → verify: visual 4.4

### 2b. Panels (each a folder under `features/dashboard/components/`, tokens/utilities only, no static `style`)
- [ ] 2.7 `UpNextHero` + `Countdown` (all hero states, glints/shimmer, View booking, Play my day / Preview my day) → verify: e2e 3.9a
- [ ] 2.8 `Agenda`, `AgendaRow`, `OpenGapRow` (compact column rules at ≤1350/≤1200, empty states, row stagger) → verify: e2e 3.9a
- [ ] 2.9 `MonthCalendar`, `CalendarGrid`, `DayButton`, `BookingHoursRow` (week start, dots, today, closed, faint, tooltip, month slide, selection travel, Edit link, inline error + retry) → verify: e2e 3.9b
- [ ] 2.10 `NeedsAttention`, `AttentionRow`, `ResolvedState` (reasons, relative day text, rays on 0-transition, `role=status`) → verify: e2e 3.9c
- [ ] 2.11 `StatisticsStrip`, `PeriodMenu` (Menu), `CustomDatesDialog`, `BookingBars`, `ReceiptsSparkline`, `BreakdownDialog` (+ Open payments link), single-day collapse, error row → verify: e2e 3.9d
- [ ] 2.12 `DayTourDialog`, `TourScene`, `TourCourse`/`Stop`/`Vessel`, `TourTransport` (dialog width `min(884px,89vw)`, keys, auto-advance, reduced motion, focus return, pause rules) → verify: e2e 3.9e
- [ ] 2.13 `DashboardSkeleton` (loading.png) + page error state with retry focus/toast → verify: e2e 3.9f
- [ ] 2.14 `index.tsx`: compose with `PageLayout` (`DateTile`, greeting, summary, `preferenceRows`: statistics, coastal, section_icons, reduce_motion), `useOwnerState` `firstRun` hides New booking/statistics row, preference `statistics`/`section_icons` consumption → verify: e2e 3.9g
- [ ] 2.15 Responsive CSS per design D12 using C1 tokens/variants (`max-wp`, `max-tablet`, `max-laptop`, `max-desktop`, `short`, arbitrary 1100/1150), logical properties, RTL mirroring of chevrons → verify: visual 4.4
- [ ] 2.16 Delete `StatCard`, `Sparkline`, `UpcomingBookings`, `TodaySchedule` and their imports; stop rendering `SetupChecklist` (file stays for C4 to delete) → verify: `grep -r "StatCard\|Sparkline\|UpcomingBookings\|TodaySchedule" ui/src` empty
- [ ] 2.17 Add `['dashboard']` invalidation to booking-type and options mutations (`booking-types/api.ts`, `settings/api.ts`) and schedule-exception mutations (`['dashboard','calendar']`) → verify: e2e 3.9h
- [ ] 2.18 i18n pass: every string `__`/`_n`/`sprintf` with translators comments, `Intl` for dates/relative/currency; `bin/make-pot.sh` picks them up → verify: `grep` for raw English literals in `features/dashboard`

## 3. Tests

- [ ] 3.1 PHPUnit `tests/Unit/PeriodTest.php`: `last_month` incl. January (previous December), DST month, leap February
- [ ] 3.2 `tests/Integration/DashboardTest.php` rewritten: shape and no legacy keys/`setup`; in-progress booking in `today_bookings`; non-UTC zone and DST-day boundaries; upcoming limit 10 and excludes today; cancelled/rejected/expired excluded; owner fallback; `buffer_minutes` (type vs default); payment embedded; 403 for a non-admin user
- [ ] 3.3 `tests/Integration/DashboardAttentionTest.php`: pending listed; finished approved + pending cash listed with `cash_due`; upcoming cash, card pending on approved, cancelled/expired excluded; `total` vs 5-item limit (filters before limit); oldest first; mark-paid removes it
- [ ] 3.4 `tests/Integration/DashboardStatisticsTest.php`: default range, each preset, `custom`; zero-fill and ordering; created-day counting, expired excluded; received net of partial refund, `paid_at` vs `updated_at`, refund after the period; fully refunded/failed excluded; `totals == sum(days)`; 422 for unknown range, bad dates, `from > to`, > 366 days, future `to`, missing custom dates; 403; DST period; the carried-over revenue scenarios from the old `DashboardTest`
- [ ] 3.5 `tests/Integration/DashboardCalendarTest.php`: counts per local day across month edges (UTC late-evening booking lands on the local day), zero-filled range, hours per day, 422 for malformed/reversed/> 42 days, 403; `GET /dashboard/day` rows, ordering, 422, 403
- [ ] 3.6 `tests/Integration/BusinessHoursTest.php`: weekly, open override replaces, adjacent ranges merge, partial block splits, all-day block closes, `24:00`, DST day, default availability when option missing; same fixture as `SlotService` offers the same windows
- [ ] 3.7 Update `SetupChecklistTest` so setup assertions stay on `SetupService` and no assertion reads `GET /dashboard` → verify: green
- [ ] 3.8 Jest in `features/dashboard/lib/*.test.ts`: `clock` (offset, DST zone, minute boundary, midnight change), `hero` (active/imminent/soon/later/tomorrow/date/none, pending skipped, ceil rounding), `openGaps` + `agenda` (buffer, 15-min threshold, no gap before first row, other-day list), `calendarGrid` (week start 0/1/6, 5 vs 6 rows, range), `period` (URL parse/serialise, invalid → default, custom bounds, formatRange), `buckets` (≤ 8, V8 split formula, single day), `sparkline` path, `tour` stops (= agenda rule), `greeting`, `summary` (plural, empty), `relativeDay` (yesterday/today/tomorrow, locale)
- [ ] 3.9 Playwright `tests/e2e/admin-dashboard.spec.ts` (fixtures: extend `tests/e2e/fixtures/bookings.php` with `seed-at <email> <minutes-from-now> [cash|paid]`; skip the clock cases within 40 min of business midnight):
  - [ ] a. hero shows "Up next in N min" for a booking 30–45 min away, `page.clock.fastForward` advances the text, a running booking reads "In session", agenda rows + open-gap row ("+ … open"), View booking opens the drawer and Escape returns focus
  - [ ] b. calendar: dot on a booked day, select a day → agenda title and rows change, `aria-pressed`, Today resets, prev/next month, Edit hours lands on Settings
  - [ ] c. attention: pending and past-cash rows, mark cash paid in the drawer → row gone, "All caught up" announced (with and without reduced motion)
  - [ ] d. statistics: switch Last 30 days / This month / Last month, custom dates (valid, reversed → inline error, 422 from server), URL survives reload, View breakdown table total equals strip, keyboard menu
  - [ ] e. Play my day: opens, ArrowRight/End/Home, auto-advance with `page.clock`, Replay, View booking pauses, Escape returns focus; with `reducedMotion: 'reduce'` no Play button and first focus on Close
  - [ ] f. loading skeleton (delayed route) and failure → "We couldn't load your dashboard" → Try again → "Dashboard loaded" + h1 focus; calendar/statistics failure isolated with their own retry
  - [ ] g. preferences: Booking statistics off hides the strip and stops its request; Section icons off; persists after reload
  - [ ] h. cross-screen: add a booking in Bookings → dashboard counts update; saving a service/hours invalidates; midnight (`clock` jump) refetches
  - [ ] i. layout at 1920×972, 1366×768, 1024, 820, 390: no horizontal overflow, single column ≤ 1000, controls ≥ 40px at 390, long client name truncates
  - [ ] j. a11y: axe on the populated dashboard with no violations; every control reachable by Tab with a visible focus ring
- [ ] 3.10 Update existing e2e: `admin-mobile.spec.ts` ("dashboard fits" asserts the new heading/panels); `admin-new-booking-paid.spec.ts` (read "Payments received" from the strip instead of the REVENUE tile); `admin-get-started.spec.ts` parked with `test.fixme` + comment "owner: C4 v8-onboarding" → verify: whole suite green apart from the parked spec

## 4. Verification

- [ ] 4.1 `composer lint && composer test && composer test:integration` green
- [ ] 4.2 `cd ui && npm run typecheck && npm run build && npm run lint:js && npx wp-scripts test-unit-js` green; `npm run lint:js` shows no static `style` props under `features/dashboard`
- [ ] 4.3 `npx playwright test` (full suite) green
- [ ] 4.4 Visual comparison with the C1 harness (`tests/visual/pairs.ts`): add pairs `dashboard` (↔ `index.html`), `dashboard-day-preview` (↔ `?preview=day`), `dashboard-loading` / `dashboard-error` (↔ `?state=loading` / `?state=error`, plugin via route interception), `dashboard-range-month` (↔ `?range=month`); capture at 1920x972, 1366x768, 1024, 820, 390; review `report.html`; record every remaining difference in `design.md` → "Known deviations"
- [ ] 4.5 Reduced-motion and RTL pass: OS reduce + preference on → no animation anywhere on the page and tour; `dir=rtl` mirrors chevrons/grid without layout breakage; long German/Finnish strings do not overflow at 390
- [ ] 4.6 Code review pass (correctness + CLAUDE.md: thin controllers, scopes on models, no raw SQL outside builder, PHP 7.4, text domain, no comments unless non-obvious) and fix findings
- [ ] 4.7 `bin/make-pot.sh` regenerated; no new tables/options/meta so `uninstall.php` is unchanged → verify: `UninstallTest` green
- [ ] 4.8 `openspec validate v8-dashboard --strict` passes
