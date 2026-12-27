## 0. Preconditions

- [x] 0.1 Confirm C1 (`v8-design-system`) and C9 (`v8-settings`) are archived; record the actual names of `Enums/FormDesign`, `ui/src/lib/formDesigns.ts`, the `solo-booking-fonts` handle and `design-system/assets/coast.{webp,png}`; if C11 landed first, reuse its `BookingForm::design()` → verify: `openspec validate v8-visitor-forms --strict` has no "Archive would refuse" info
- [ ] 0.2 (skipped: the old form's baselines in git history serve as the "before") Capture "before" screenshots of the current form (Coast-less) at 1366×768 and 390×844 into `tests/visual/.output/c10-before/` for the review → verify: files exist

## 1. Backend

- [x] 1.1 `Enums/FormDesign` exists (create per C11 D3 only if C9 did not) → verify: `FormDesign::sanitize(' Bloom ')` = `bloom`, `sanitize('neon')` = null (unit test 3.1)
- [x] 1.2 `Shortcodes/BookingForm::design( ?string $override = null ): string` resolver; `callback()` calls it with `null` → verify: integration 3.3
- [x] 1.3 `BookingForm::callback()`: localize `design`, `owner_name` (`Option name`), `bio` (`Option bio`), `max_advance` (int days, default 30, clamped ≥ 0), `style_url` (`build/frontend.css?ver={asset version}`); print `<div id="solo-booking" data-design="…">` with `esc_attr`; keep every existing key → verify: integration 3.3
- [x] 1.4 `BookingService::createFromPublic()` result adds `status` and `start_utc` / `end_utc` (ISO 8601 `Z`, from the stored booking columns) → verify: integration 3.2
- [x] 1.5 `BookingController::book()` adds `manage_token` = `ManageLinks::token( Booking::findOrFail( $id ) )` (re-read so an existing seed is reused) → verify: integration 3.2 token-equals-email case
- [x] 1.6 `CustomerBookingService::present()` adds `amount`, `paid_amount` (int minor units) and `payment_method` (payment relation `method` or null) → verify: integration 3.4
- [x] 1.7 `composer lint` (PHPCS + PHPCompatibilityWP 7.4) clean for touched files → verify: exit 0

## 2. UI

### 2a. Foundation
- [x] 2.1 `frontend/types.ts` + `types/global.d.ts`: `VisitorConfig` (new keys), `SlotRecord`, `BookResult`, `ManagedBooking` (+ payment fields), `FlowState`, `FlowEvent` → verify: `npm run typecheck`
- [x] 2.2 `frontend/config.ts` `readConfig(mount)`: design from `data-design` → `soloBooking.design` → `coast`, validated against `FORM_DESIGNS` → verify: Jest 4.1
- [x] 2.3 `api/client.ts` (move fetch code from `lib/api.ts` and `lib/manage.ts`; keep `refreshNonce`), `api/queries.ts` (`visitorKeys`, `useServices`, `useAvailability`, `useManagedBooking`, `useCancelBooking`) with the invalidation map from design.md → verify: typecheck; Jest 4.8
- [x] 2.4 Delete `lib/api.ts` call code, `hooks/useFetchBookingTypes.ts`, `hooks/useMonthlySlots.ts`, `components/fields.tsx`, `components/PaymentMethods.tsx`, `frontend.css`; keep `lib/timezone.ts`, `lib/locale.ts`, `lib/payments.ts`, `lib/manage.ts` (`manageTimes`, token helpers) → verify: `npm run lint:js`, no dangling imports

### 2b. Pure flow modules (each paired with its Jest task in group 4)
- [x] 2.5 `flow/slots.ts`: `toRecords`, `groupByLocalDate`, `monthWindow`, `weekWindow`, `adjacentDates`, `nextDaySuggestion`, `dayPeriod`, `monthsInWindow(today, maxAdvance)`
- [x] 2.6 `flow/zones.ts`: `zoneOptions`, `offsetLabel`, `cityName`, `defaultHour12(locale)`
- [x] 2.7 `flow/billing.ts`: `payableCents` (via `@/lib/money` `depositCents`), `offeredMethods` (via `lib/payments.ts`), `billText`, `submitLabel`, `paidLine`
- [x] 2.8 `flow/validation.ts`: `validateDetails`, `FIELD_ORDER`, `isEmail`
- [x] 2.9 `flow/ics.ts`: `buildIcs({ id, host, service, business, startUtc, endUtc, now })` (escaping, folding, CRLF)
- [x] 2.10 `flow/reconcile.ts`: `waitForApproval(read, { attempts: 8, intervalMs: 1500, sleep })` → `'approved'|'pending'|'failed'`
- [x] 2.11 `flow/owner.ts`: `firstName`, `bookHeading`
- [x] 2.12 `flow/machine.ts`: `initialState(spec)`, `reducer` implementing the D2 event table

### 2c. Hooks
- [x] 2.13 `hooks/useBookingFlow.ts`: reducer + `useServices` + `useAvailability` + submission (ref latch, 409/422/other mapping, slot invalidation) + card hand-off + reconciliation + redirect → verify: Jest 4.9 (hook with mocked client)
- [x] 2.14 `hooks/useStepFocus.ts`: focus `h2` on step change, scroll into view when the form top is above the viewport, `behavior` from reduced motion → verify: e2e 5.5

### 2d. Styles and components
- [x] 2.15 `styles/index.css` (`@layer reset, base, components, designs`), `styles/tokens.css` (tokens on `.container`/`.app`), `styles/base.css` (boundary `all: initial`, container `solo`, reset, type, focus ring, `[hidden]`, keyframes `arrive/stamp/breathe/rotate`, reduced-motion kill switch), logical properties only, px only → verify: `npm run build`; `grep -E "rem|direction: ?ltr" build/frontend.css` empty
- [x] 2.16 Atoms with co-located CSS: `Icon` (V8 glyph paths, `directional` mirror class), `Button` (primary/quiet/danger/square/back, `busy`), `Spinner`, `BrandMark` (per design), `ServiceMark` (shape/tone by id, geometric|botanical), `Skeleton` → verify: typecheck, lint
- [x] 2.17 Molecules: `Field`, `ServiceCard`, `StepProgress`, `Summary`, `InfoNotice`, `MessageState`, `MonthGrid` (week start, aria labels), `WeekStrip`, `SlotList` (periods, suggestion), `ZonePicker`, `HourCycleToggle`, `PaymentChoice`, `BillLine` → verify: typecheck, lint
- [x] 2.18 Organisms: `ServiceList`, `SchedulePicker` (`variant: 'month'|'week'`, loading/error/empty states), `StripeCheckout` restyled (appearance from tokens, Pay/Retry/Processing/Confirming, alert on error, no back link) → verify: typecheck, lint
- [x] 2.19 Views: `LoadingView`, `LoadErrorView`, `NoServicesView`, `ServicesView`, `TimeView` (unavailable/blocked messages, conflict notice), `DetailsView`, `CardView`, `ConfirmationScreen` (success/processing/failed, .ics download, Book another, Manage booking), `ManageBooking` (appointment, confirm, cancelled, not found, error, 422 handling, Back to confirmation), `BookingForm` → verify: typecheck, lint
- [x] 2.20 `designs/types.ts`, `designs/index.ts`, `designs/coast` (side panel, banner ≤810, compact summary, steps, artwork via `image-set`), `designs/bloom` (centred header, tiles 2-col → list ≤630, botanical palette), `designs/tempo` (header with owner, service bar with Change, week strip, finished 490) — all container breakpoints from design.md → verify: build; visual 6.3
- [x] 2.21 `App.tsx` + `frontend.tsx`: closed shadow root, `<link>` to `style_url` before a hidden `.container`, reveal on load/error/3 s, `QueryClientProvider`, `?sb_manage` routing → verify: e2e 5.4 FOUC case
- [x] 2.22 `package.json`/webpack: visitor entry no longer imports Tailwind, `react-day-picker`, `date-fns`, `react-icons` (still used by admin, so no dependency removal unless unused); record `build/frontend.js` + `.css` sizes before/after in the PR notes → verify: `npm run build` size listing
- [x] 2.23 `ui/src/frontend/README.md`: folder rules (views don't fetch, components don't read config, designs hold no business rules, flow has no React) and how to add a design → verify: reviewed

## 3. Tests — PHP

- [x] 3.1 Unit: `FormDesign::sanitize` (case, whitespace, unknown, non-string) — only if created here
- [x] 3.2 Integration `PublicBookingResponseTest`: cash → `status approved`, null secret, token, UTC bounds = duration; card (Stripe processor faked as in existing tests) → `pending` + secret; captured confirmation email's `sb_manage` equals `manage_token` and `GET manage/{token}` is 200; 409 response has no token; New York fall-back date instants equal stored `start_utc`/`end_utc`
- [x] 3.3 Integration `BookingFormFlagsTest` (extend): `design` follows `form_design`, corrupt option → `coast`, `data-design` attribute present and escaped, `owner_name`/`bio`/`max_advance`/`style_url` present with types, existing keys unchanged; block render outputs the same markup (`BookingFormBlockTest`)
- [x] 3.4 Integration `ManageBookingTest` (extend): `amount`, `paid_amount`, `payment_method` for cash, card and free bookings; no `manage_seed` in any response
- [x] 3.5 Integration: admin booking list/detail responses contain no manage token (guard for the spec scenario)

## 4. Tests — Jest (`npx wp-scripts test-unit-js`)

- [x] 4.1 `config.test.ts`: precedence data-design → config → coast; invalid values
- [x] 4.2 `flow/slots.test.ts`: records from month payloads (midnight end), grouping in New York vs Tokyo (date shift), DST spring-forward/fall-back days, month/week windows, earlier/later targets, periods, next-day suggestion threshold, months in window for max_advance 0/30/365
- [x] 4.3 `flow/zones.test.ts`: option order and de-dupe (browser = business), suffixes, invalid zone dropped, fixed-offset label, offset label `GMT-5`, `defaultHour12` for en-US / de-DE
- [x] 4.4 `flow/billing.test.ts`: free, deposit 0, cash wording, card deposit, card full, method availability with/without key, single method preselect
- [x] 4.5 `flow/validation.test.ts`: messages, order, email formats, whitespace-only
- [x] 4.6 `flow/ics.test.ts`: UTC stamps, escaping `,;\\` and newlines, folding at 75 octets, CRLF, UID host
- [x] 4.7 `flow/reconcile.test.ts`: approved on 2nd read stops polling; 8× pending → pending; expired → failed; network errors count as attempts
- [x] 4.8 `flow/machine.test.ts`: every row of the D2 event table incl. single service, `opensOnFirstService`, conflict keeps fields/method and date, restart re-applies auto-choose
- [x] 4.9 `hooks/useBookingFlow.test.tsx`: double submit sends one request; 409 invalidates slots; card path → reconcile → success; redirect only on approved
- [x] 4.10 `styles/tokens.parity.test.ts`: shared font family names, motion durations/easings and focus width equal `design-system/tokens.css`
- [x] 4.11 `owner.test.ts`: first name, empty name heading

## 5. Tests — Playwright e2e (`tests/e2e`)

- [x] 5.1 Rewrite `support/booking-form.ts` for the step flow (`chooseService`, `pickFirstTime(day)`, `fillDetails`, `submit`, design-aware via `data-design`); add `support/wp.ts` helpers `seedService({ name, price, deposit })` and `setDesign(design)` (option via WP-CLI)
- [x] 5.2 Update `customer-books-cash.spec.ts` (V8 copy: "Confirm booking", "You're booked!"), `customer-manage-cancel.spec.ts` (new manage copy), `customer-mobile.spec.ts` (all three designs at 390, 44px targets), `admin-booking-form-block.spec.ts` (mount has `data-design`)
- [x] 5.3 New `customer-designs.spec.ts`: the shared journey (verify-visitor.cjs order: service, 24h, zone change to Asia/Dhaka, later/earlier, pick time, empty submit → 3 errors, fill, back to time, re-pick keeps email, book with cash → success, Add to calendar downloads `BEGIN:VEVENT`, Book another, free service has no payment fieldset) × coast/bloom/tempo × 1440 and 390 (390 with reduced motion); asserts no horizontal overflow at each step
- [x] 5.4 New `customer-states.spec.ts`: single service (no progress/back), free service, no times (availability window empty via schedule exception), payment unavailable (cash off, no Stripe), slot taken on submit (seed the same slot before submit → notice, fields kept, slot gone), 422 message, services load error + Try again (`page.route` abort once), slot load error + Try again, no services, delayed stylesheet (route delay 1 s → container hidden then shown), double-click sends one `bookings/book`, manage from confirmation + Back to confirmation, manage cancel closed (cutoff) and 422 on cancel
- [x] 5.5 New `customer-theme-isolation.spec.ts`: baseline computed styles/boxes (list in spec) for each design's services/time/details steps at 1366 and 390; inject hostile CSS (`html{font-size:10px}`, ancestor font/letter-spacing/text-transform/text-align/line-height/color/word-spacing, `*{box-sizing:content-box;line-height:3}`, `button,input,select,textarea,h1,h2,p{…!important}`, `#solo-booking{--soft:red;--accent:red}`) and assert deep equality; RTL page (`dir=rtl`) no overflow and mirrored layout; focus moves to `h2` on step change
- [x] 5.6 New `customer-a11y.spec.ts`: axe-core (no serious/critical) on services, time, details, confirmation, manage for each design; keyboard-only booking per design; reduced motion → `animation-name: none` on step change; normal → `arrive`
- [ ] 5.7 (not added: no Stripe test keys/webhook forwarding here; listed in docs/redesign/C12-FOLLOWUPS.md) New `customer-card.spec.ts` (skipped unless `E2E_STRIPE_PK`/`E2E_STRIPE_SK`/`E2E_STRIPE_WHSEC` and a forwarding webhook are configured): 4242 card → reconcile → success; 4000 0000 0000 0002 → decline alert + Retry → success with 4242; deposit wording on success

## 6. Verification

- [x] 6.1 PHP: `composer lint`, `composer test`, `composer test:integration` green
- [x] 6.2 UI: `cd ui && npm run typecheck && npm run build && npm run lint:js && npx wp-scripts test-unit-js` green
- [x] 6.3 Visual: add pairs to `tests/visual/pairs.ts` — plugin `/book/` with `form_design` coast|bloom|tempo vs `booking.html?style=…` and `frontend.html?scene=time|details|success|manage|conflict|unavailable|blocked|error` (card scene compared by layout only), on the V8 seed (Bennett Design Studio, Maya Bennett, catalog.js services); capture at 1920×972, 1366×768, 1024, 820, 390; review `report.html`; record remaining deviations in design.md "Known deviations from V8"
- [x] 6.4 Regression baselines: replace C1's visitor baseline with the three designs' service steps at 1366×768 and 390×844 (`--update-snapshots`, deliberate), then `npm run visual:regress` green
- [x] 6.5 Full `npx playwright test` suite green (including untouched admin specs)
- [x] 6.6 (Twenty Twenty-One installed temporarily: all three designs at 390 and 1366, services and details, render untouched; RTL via e2e; long German strings not checked) Manual spot check on Twenty Twenty-Five and one classic theme (Twenty Twenty-One) plus a page with `dir=rtl`; long German strings at 390
- [x] 6.7 Bundle check: `build/frontend.js` and `build/frontend.css` sizes recorded; no request to `build/index.css` on the booking page
- [x] 6.8 Code review (correctness + CLAUDE.md rules: PHP 7.4, no raw SQL, constants for statuses, money helpers, no comments without why) with findings fixed
- [x] 6.9 `openspec validate v8-visitor-forms --strict` passes
