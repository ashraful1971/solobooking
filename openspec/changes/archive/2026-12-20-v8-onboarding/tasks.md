## 0. Preconditions

- [x] 0.1 C1 (`v8-design-system`) and C3 (`v8-dashboard`) are implemented and archived; branch `feat/coast-v8` is green (`composer test:integration`, `npx playwright test`) → verify: note any pre-existing failure here
- [x] 0.2 Read C3's final dashboard page/header and C5's service mutations; adapt names to D4 (behaviour is binding) → verify: seam sketch in the PR description

## 1. Backend (PHP)

- [x] 1.1 `Booking::scopeNotExpired()` (status != `BookingStatus::EXPIRED`) with `@method` docblock; reuse C3's scope if it already exists → verify: 3.1
- [x] 1.2 `Support\BusinessProfile::ownerName()` (current user `display_name`, fallback `get_bloginfo('name')`) → verify: 3.1
- [x] 1.3 `SetupService`: inject `TimezoneService`; `hours()` returns `{weekdays, timezone}` (refactor `hasAvailability()` into a weekday count); add `has_bookings`, `accepts_cash`, `profile`, `services` (`total_count`, `active_count`, `preview` via `BookingType::offered()->order_by('id','ASC')->limit(3)`), `booking_page`; drop `booking_page_url` → verify: 3.1
- [x] 1.4 `BookingPage::summary(?WP_Post): ?array` (`id,title,url,edit_url` with `current_user_can('edit_post')` check); `ensure()` runs in `DB::withLock('booking_page', 5, …)`, returns `summary + created`; no behaviour change to `current()`/`recordIfMissing()` → verify: 3.2, 3.3
- [x] 1.5 `SetupController::show()` (thin, delegates to `SetupService`) and `Route::get('/setup', …)` in the `AuthMiddleware` group → verify: 3.1
- [x] 1.6 `DashboardService::summary()` drops `setup` and its `SetupService` dependency (adapt to C3's final constructor) → verify: 3.4
- [x] 1.7 Confirm no new tables/options/meta/cron: nothing to add to `uninstall.php` (`booking_page_id` already removed) → verify: `UninstallTest` unchanged and green
- [x] 1.8 `composer lint` clean (PHP 7.4 floor)

## 2. UI

- [x] 2.1 `lib/queryKeys.ts` add `setup`; `types/api.ts` replace `SetupStatus` with the new shape (+ `BookingPageSummary`, `PublishResult`); drop `DashboardData.setup`
- [x] 2.2 `lib/queryClient.ts`: `MutationCache.onError` skips mutations with `meta.inlineError` → verify: 4.5
- [x] 2.3 `lib/embed.ts` (C11's pure module: `BLOCK_NAME`, `shortcode()`, `embedGuidance()`, `ONE_METHOD_NOTE`); create only if C11 has not landed, with identical exports
- [x] 2.4 `components/molecules/ArtBanner` (`size lg|sm`, `design-system/assets/coast.webp`, logical gradient, decorative) + any missing `Icon` glyphs (`sparkle, code, eye, edit, copy, link, list`) → verify: 4.7 visual
- [x] 2.5 `shared/setup/lib/ownerState.ts` (`deriveOwnerState`, `firstRunHeader`), `lib/steps.ts` (copy, summaries, action labels, routes), `lib/returnFlow.ts` (`parseStep`, `isStepComplete`, `returnHint`) → verify: 4.2–4.4
- [x] 2.6 `shared/setup/api.ts`: `useSetup` (staleTime 15s, `refetchOnWindowFocus: true`), `usePublishBookingPage` (`meta.inlineError`, invalidates `setup`) and `useInvalidateSetup()`; delete `useCreateBookingPage` from `features/dashboard/api.ts` → verify: 5.2
- [x] 2.7 `StepRow`, `ProgressSegments` (`sb-fill-x`), `LinkRow` screen-specific atoms (token classes, logical properties, no inline styles)
- [x] 2.8 `SetupHero` (ArtBanner, ordered steps, `aria-current`, `aria-disabled` + description on locked publish, payments footer) and `BookingPageSidePanel` (status Badge, Avatar profile, services/placeholder, embed prompt) → verify: 5.1, 4.7
- [x] 2.9 `FirstBookingView` (share `CopyField`, "Add a booking" → `/bookings?new=1`) → verify: 5.1
- [x] 2.10 `SetupGate` (pending skeleton `aria-busy`, error + retry, hero, first booking, else children) and `useOwnerState()`; `SetupWarning` (`Notice` warning + Continue by priority) → verify: 5.1, 5.5
- [x] 2.11 `BookingPageDialogsProvider` + `useBookingPageDialogs()` and `BookingPageDialog` (one `Dialog size="md"`, views manage/preview/publish/created/embed, polite title announcement, focus fallback to `h1`, dismissal blocked while publishing) mounted once at the app root → verify: 5.3, 5.4, 5.6
- [x] 2.12 Publish flow in the dialog: confirm, single request, "Creating…" + `aria-busy`, inline `role="alert"` failure with focused "Try again", created vs found copy → verify: 5.3
- [x] 2.13 `BookingLinkTools` (Copy booking link + chevron IconButton "Booking page options" with Tooltip; clipboard failure opens the manager with the link selected); `index.ts` public surface → verify: 5.1
- [x] 2.14 `SetupReturnBar` + `useSetupReturn(step).onSaved()` (invalidate+refetch, navigate `/dashboard` + "Setup updated" toast when complete, else hint change) → verify: 5.2
- [x] 2.15 Dashboard page: mount `BookingLinkTools`, `<SetupGate>`, `<SetupWarning/>`, first-run header copy and hidden New booking/statistics row per D4; delete `SetupChecklist.tsx`, `features/dashboard/setup.ts` and `setup.test.ts` → verify: `grep -r "SetupChecklist\|isSetupComplete\|useCreateBookingPage" ui/src` empty
- [x] 2.16 Services screen: `SetupReturnBar step="service"` on `?step=service`, open New service editor when the catalog is empty, call `onSaved()` after successful save; invalidate `setup` in `useInvalidateTypes` → verify: 5.2
- [x] 2.17 Settings: `SetupReturnBar` for `hours`/`payments` from `?step=`, `onSaved()` after successful `useSaveSettings`, invalidate `setup` in `useSaveSettings`; "Booking page" `LinkRow` in the Booking form panel calling `open('manage')` → verify: 5.2
- [x] 2.18 Bookings: open the existing New booking flow when `?new=1` then clear the param; invalidate `setup` after admin create booking → verify: 5.1
- [x] 2.19 Eslint `react/forbid-dom-props` clean in `shared/setup` and `ArtBanner` (dynamic values via CSS variables only)
- [x] 2.20 Remove obsolete inline-style/legacy-class usages touched by this change; strings use `__`/`_n`/`sprintf` with `solo-booking` → verify: `npm run lint:js`

## 3. Tests — PHP integration

- [x] 3.1 `tests/Integration/SetupEndpointTest.php`: auth (unauthenticated, editor role refused), fresh shape (exact array), flag transitions, `has_bookings` (past/cancelled count, expired does not), services summary (3 oldest active, `total_count` incl. hidden), hours weekdays + timezone, profile fallbacks
- [x] 3.2 Same file: `booking_page` for recorded/block/shortcode pages, `edit_url` present for admin and null when `edit_pages` removed, trashed page → null, **GET never creates/publishes a page** (page count unchanged)
- [x] 3.3 `POST setup/booking_page`: `created` true then false with same id, existing unrecorded shortcode page reused, insert failure (`wp_insert_post_empty_content` filter) → 500 and nothing recorded, two sequential calls leave one page
- [x] 3.4 Update `SetupChecklistTest` (reads `/setup`, new keys, `payments_blocked` assertions), `DashboardTest` asserts no `setup` key; keep `payments_blocked` options assertions
- [x] 3.5 Update any other test reading `dashboard.setup` (`grep -rn "\['setup'\]\|booking_page_url" tests`)

## 4. Tests — Jest

- [x] 4.1 `ownerState.test.ts`: full truth table over `has_service × has_availability × has_booking_page × payments_blocked × has_bookings` (kind, nextStep, total 3/4, publish enabled, firstRun), quiet-day invariance (no today input), `firstRunHeader` copy with/without name
- [x] 4.2 `steps.test.ts`: done summaries (`2 active · X and more`, `5 days a week`), singular/plural, "View services" vs "Add service", route targets
- [x] 4.3 `returnFlow.test.ts`: `parseStep` (valid, `payment` → ignored, junk), `isStepComplete` per step, `returnHint` copy for complete/incomplete
- [x] 4.4 `embed` contract test: `BLOCK_NAME` equals `ui/src/blocks/booking-form/block.json` name and `shortcode()` equals `[solo-booking]`
- [x] 4.5 `queryClient` test: mutation with `meta.inlineError` does not toast, others do
- [x] 4.6 Component tests (`@testing-library` if present, else covered by e2e): `ProgressSegments` fill count, locked publish `aria-disabled`
- [ ] 4.7 Visual pairs (see group 6) — listed here for traceability only

## 5. Tests — Playwright e2e

- [x] 5.0 Fixture `tests/e2e/fixtures/setup-state.php <start|blocked|ready|empty|quiet|incomplete-bookings|existing-page>` (builds on `reset.php`); helper `setupState()` in `tests/e2e/support/wp.ts`
- [x] 5.1 `admin-onboarding.spec.ts` — states: `start` (0 of 3, Add service highlighted, publish locked), `blocked` (4 steps incl. payments), `ready`, `empty` (first-booking view, copy link, Add a booking → New booking opens), `quiet` (regular dashboard, no hero/warning), filtered-empty Bookings shows no onboarding, `incomplete-bookings` warning + Continue target
- [x] 5.2 Same file — guided journey on a fresh site: Add service → Services (return bar, editor open) → save → back on dashboard "1 of 3" with "Setup updated"; hidden service stays with incomplete hint; Set hours → save → back; empty schedule stays; payments step: cash on → back
- [x] 5.3 Same file — publish: confirm dialog text, no request before confirm, success view, hero done, customer visits the URL; **failure** via route abort/500 keeps dialog + alert + "Try again" focused + progress unchanged, then retry succeeds; double-click sends one request
- [x] 5.4 Same file — manager: Copy link (clipboard permitted), clipboard denied → input selected + hint, Edit page link present for admin (`post.php?post=`), existing page (`existing-page` state) shows URL and no Create page, opens from header chevron / side panel / Settings → Booking form
- [x] 5.5 Same file — page trashed in WP then window refocus reopens Publish step; embed dialog shows block steps + `[solo-booking]` copy
- [x] 5.6 Same file — keyboard/a11y: Tab order, Esc closes and returns focus to opener, focus to `h1` when opener removed, locked publish announced, axe scan of hero, manager, publish, embed
- [x] 5.7 Same file — responsive: 1366 side-by-side, 1024 single column, 820 two-up side panels, 390 no horizontal scroll and ≥40px controls; reduced-motion emulation → computed `animation-name: none` on segments/skeleton
- [x] 5.8 Update `admin-get-started.spec.ts` (region/heading names, "0 of 3 steps complete", confirmed publish) and `admin-settings-payments.spec.ts` line asserting "Choose how customers pay" → "Choose a payment method"; grep other specs for `Get started` / `Create my booking page` / `Copy Shortcode` and update
- [x] 5.9 Run the full suite once with `retries=0` to confirm no flake from the new fixtures

## 6. Verification

- [x] 6.1 `composer lint` · `composer test` · `composer test:integration` green
- [x] 6.2 `cd ui && npm run typecheck && npm run build && npm run lint:js && npx wp-scripts test-unit-js` green
- [x] 6.3 `npx playwright test` (whole suite) green
- [x] 6.4 (pairs `onboarding-*` in tests/visual/pairs.ts via `setup:`; diffs recorded in design.md) Visual comparison with the C1 harness (`tests/visual`): add `tests/visual/fixtures/setup-states.php` and pairs in `pairs.ts` at 1920×972, 1366×768, 1024, 820, 390 for `?demo=start` (`first-setup.png`; 390 ↔ `setup-mobile.png`), `?demo=blocked`, `?demo=ready`, `?demo=empty` (`first-booking.png`), `?demo=quiet`, `?open=page` (`booking-page.png`), `?open=embed`, publish confirmation, created view; record every deviation and diff% in the PR and keep design.md "Known deviations" accurate; refresh regression baselines only for shared chrome that changed
- [x] 6.5 Manual check on normal and folded WP menu, 200% zoom, long translated labels (pseudo-locale), RTL (`dir=rtl`) mirroring of chevrons/arrows
- [x] 6.6 Bundle check: no "Sample address", "Simulation only", "WordPress editor preview", `?demo=` in `build/*.js`
- [ ] 6.7 Code review (correctness + CLAUDE.md: thin controller, scopes on models, PHP 7.4, no raw SQL, text domain, no comments) and fix findings
- [ ] 6.8 `openspec validate v8-onboarding --strict` passes; archive, commit and push to `feat/coast-v8` per the roadmap
