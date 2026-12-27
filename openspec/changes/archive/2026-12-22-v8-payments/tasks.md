## 0. Preconditions

- [x] 0.1 On `feat/coast-v8` with C1 (`v8-design-system`) implemented; `composer test`, `composer test:integration`, UI checks and `npx playwright test` green before starting (note any pre-existing failure here) — branch feat/coast-v8-c8 off feat/coast-v8 with C1–C6 merged; no pre-existing failures
- [x] 0.2 Reconcile the C6 contract: open `ui/src/shared/booking-editor/`; confirm `BookingDialog({ bookingId, onClose })` and the mark-paid hook (invalidates `bookings, clients, dashboard, payments, slots`, toast "Cash payment recorded"); if names/props differ adapt only this change's import sites, and if the toast differs align C6's copy → verify: typecheck
- [x] 0.3 Check `Support\Period` for the `last_month` preset (added by C3). If absent add it exactly as C3 specifies (whole previous business-local month) with PHPUnit → verify: `composer test`
- [x] 0.4 Check for existing `lib/downloadCsv.ts` and an `ArtworkBanner`/artwork atom (C6/C1). If absent: extract `downloadCsv` from `features/bookings/api.ts` (call site updated) and add atom `ArtworkBanner` → verify: bookings export e2e still green
- [x] 0.5 Check the C1 `Icon` set for `cash`, `card`, `hourglass`, `copy`, `download`, `check`, `x`, `calendar`, `search`, `sliders`, `left`, `right`, `down`, `arrow`; add any missing glyph from the V8 `shell.js` icon set → verify: typecheck

## 1. Backend (PHP)

- [x] 1.1 `CreatePaymentsTable`: add `paid_at datetime DEFAULT NULL`, `refunded_amount bigint NOT NULL DEFAULT 0`, `KEY idx_paid_at (paid_at)` (dbDelta spacing rules)
- [x] 1.2 `Migrations/AddPaymentReceiptColumns` (design D1): guarded `ALTER` for column/index, idempotent backfill statements, `down()` writing JSON back then dropping index/columns; append it LAST to `with_migrations` in `solo-booking.php`
- [x] 1.3 `Payment`: `$fillable` + `paid_at`, `refunded_amount`; `$casts` `refunded_amount => int`; `netAmount()`
- [x] 1.4 `Relation::HAS_ONE`, `Model::hasOne()`, `loadRelations` first-record handling, `QueryBuilder::relationSubquery` accepts `hasOne` for `where_has`/`where_doesnt_have` (`with_count` stays hasMany); `Payment::booking()`
- [x] 1.5 `Support\Period::between( …, ?int $maxDays = null )` (cap only when null); `Support\Series::buckets()`; `TimezoneService::utcToLocal()`
- [x] 1.6 Writers: `StripeWebhookHandler::applyIntent` sets `paid_at` (intent JSON in `data` without the synthetic key); `recordRefund` sets `refunded_amount` (full refund also status refunded, `refunded_amount = amount`); `BookingService::markPaid` and `createFromAdmin(paid)` set `paid_at` and stop overwriting `data`
- [x] 1.7 `Payment` scopes (design D2): `inPeriod`, `received`, `state`, `method`, `matching`, `cashToCollect`, `forList` + `$sortable`; `@method` docblocks
- [x] 1.8 `DashboardService::trends()` revenue → `Payment::query()->received()->where_range( 'paid_at', ...$period->bounds() )` bucketed by `paid_at` with `netAmount()`; remove the JSON/`updated_at` fallback closures
- [x] 1.9 `App/Http/Requests/PaymentFiltersRequest` (enum/date/length rules, both-or-neither `from`/`to`, 366-day cap → `ValidationException`)
- [x] 1.10 `App/Services/PaymentReport`: `period()` (incl. `all`), `query()` shared by list and export, `list()`, `summary()` (design D4), `export()` (`chunk( 500 )`, `Csv::build`, translated header/labels), `present()` (state, reference, is_deposit, can_mark_paid, received_amount, local times, booking block via one `loadRelations` for types)
- [x] 1.11 `PaymentController`: `index`, `summary`, `export` (thin) and routes `GET /payments/summary`, `GET /payments/export` registered before any parameterised payments route, inside the `AuthMiddleware` group
- [x] 1.12 `composer lint` clean (PHP 7.4 compat, text domain)

## 2. UI

- [x] 2.1 `types/api.ts` (`PaymentRow`, `PaymentState`, `PaymentSummary`, `PaymentFilters`) replacing `Payment`; `lib/queryKeys.ts` unchanged key `payments`
- [x] 2.2 `features/payments/lib/filters.ts` (state, reducer rules, `toParams`, `toExportParams`, bucket/method/tab semantics), `lib/period.ts` (presets, label, custom-range validation incl. 366 days), `lib/chart.ts` (axis labels, hint text, bar heights), `lib/dates.ts` (`relativeDay`, row/title labels), `lib/state.ts` (state → label/tone/dialog title/method label)
- [x] 2.3 `features/payments/api.ts`: `usePayments`, `usePaymentSummary` (keys `['payments','list'|'summary', …]`, `keepPreviousData`), `useExportPayments` (`downloadCsv`, toasts)
- [x] 2.4 `components/PeriodMenu.tsx` (`Menu` with checked preset, Custom opens) and `CustomRangeDialog.tsx` (Dialog sm, `max` = summary `today`, validation messages, focus return)
- [x] 2.5 `components/ReceivedPanel.tsx` (`ArtworkBanner`, total, count), `ActivityChart.tsx` (buttons, `Tooltip`, axis, hint, `--height`/`--delay` props, grow animation), `MethodList.tsx`
- [x] 2.6 `components/CashToCollect.tsx` (≤2 rows, total, empty line, "View all N cash payments")
- [x] 2.7 `components/PaymentRow.tsx`, `PaymentSortHeader.tsx`, `ActiveFilters.tsx`, list skeleton rows; grid classes per design breakpoint table
- [x] 2.8 `components/PaymentDialog.tsx` (banner, identity, dl rows, reference `CopyField`-style button with failure fallback, View booking, Mark as paid) and `MarkPaidConfirm.tsx` (copy from `confirmCash`, error `Notice`, busy state)
- [x] 2.9 `index.tsx`: `PageLayout` header (tile, summary live region, period menu, Export), tabs, search (300 ms debounce), pager, empty/no-match/error/loading states, ≤1000px scroll-into-view, selection and focus-return rules, `BookingDialog` hand-off
- [x] 2.10 Remove old `features/payments` markup, `sb-cell-*` usages, inline styles; `grep -rn "sb-btn\|sb-table\|style={{" ui/src/features/payments` empty
- [ ] 2.11 i18n pass: every string via `__`/`_n`/`sprintf` with translator comments; run `bin/make-pot.sh` and confirm new strings in the POT — strings done via __/_n/sprintf with translator comments; POT regeneration left to C12 (owns languages/solo-booking.pot)

## 3. Tests

- [x] 3.1 PHPUnit `SeriesTest` (+buckets: 5/30/35/1/366 days, sum preserved), `PeriodTest` (+`maxDays` lift/cap), `TimezoneServiceTest` (+`utcToLocal` DST/garbage)
- [x] 3.2 Integration `PaymentReceiptMigrationTest`: columns/index exist; backfill from JSON incl. `updated_at` fallback; second run no-op; `down()` restores JSON and drops columns; uninstall drops the table
- [x] 3.3 Integration writers: webhook success sets `paid_at`; partial and full refund set `refunded_amount`/status; `markPaid` and admin-paid set `paid_at` and keep `data`; update `StripeWebhookTest`, `ReleaseReviewFixesTest`, `DashboardTest` (fixtures use `paid_at`/`refunded_amount`, assertions on columns)
- [x] 3.4 Integration `ModelTest`/`QueryLayerTest`: `hasOne` eager load (null case, query count), `where_has` over `hasOne`, `with_count` on `hasOne` throws
- [x] 3.5 Integration `PaymentsListTest`: auth (anon/non-admin refused), pagination envelope, each filter, filters-before-pagination `total`, time basis, business-local day boundaries (NY, DST day), search variants, sort whitelist + stable tie-break, state mapping incl. `closed`, `booking: null`, validation 422 matrix, `per_page` cap/clamp, no `data` leakage
- [x] 3.6 Integration `PaymentsSummaryTest`: net totals (partial/full refund, failed, pending excluded), method totals, buckets (30/5 days, local-day assignment, sum = total), counts ignore list filters, cash-to-collect rules (upcoming/ended/cancelled/card), `has_any`, `period=all` beyond 366 days, custom range cap, dashboard parity
- [x] 3.7 Integration `PaymentsExportTest`: parity with list (rows, order, > one chunk of 500 via chunk size), formula-safe cells, local dates, auth
- [x] 3.8 Integration `CanMarkPaidParityTest`: for status × method × booking status, `can_mark_paid` equals whether `POST bookings/{id}/mark_paid` succeeds (200) or is rejected (422) — lives in PaymentsSummaryTest::test_can_mark_paid_matches_the_mark_paid_endpoint
- [x] 3.9 Jest: `filters.test.ts` (every reset rule, toggles, param building incl. bucket range), `period.test.ts`, `chart.test.ts` (step, axis labels < 5 days, hint singular/plural), `dates.test.ts` (Today/Yesterday/Tomorrow, year rules), `state.test.ts`
- [x] 3.10 Playwright `tests/e2e/admin-payments.spec.ts` with seeded payments (`support/wp.ts` helper to seed completed/pending/refunded/failed payments): header + default period; tab/search/sort/pager; bar filter and method filter with chips and Clear; custom dates validation; cash to collect → View all; payment dialog for paid deposit and pending cash; Mark as paid confirm → toast, row and totals update, Back path, server-refusal path (booking cancelled in the meantime); View booking opens the booking dialog; copy reference; export download parity (`Download` event, row count); empty period/no-match/never states; list 500 error + retry; keyboard (period menu, dialog focus return, Escape); 390px no horizontal overflow and phone columns; 820px single column; reduced motion (emulated) bars at final height — 14 tests; server refusal path uses a payment settled meanwhile (markPaid refuses a non-pending payment)
- [x] 3.11 Update `tests/e2e/admin-mobile.spec.ts` payments test to the new DOM (row shows amount and status at 390px without overflow)
- [x] 3.12 Add `tests/visual/pairs.ts` entries: payments (default), payments filtered by bar, payment details (paid), payment details (pending cash), custom dates dialog, period menu, empty period, load error — at 1920×972, 1366×768, 1024, 820, 390 — and the V8 concept URLs `payments.html` with matching setup actions; seed fixture payments equal to the V8 sample (18 payments, 14 paid, 2 pending cash, 1 refunded, 1 failed) — empty-period pair not added (no V8 concept state); its DOM is covered by e2e + axe

## 4. Verification

- [x] 4.1 `composer lint && composer test && composer test:integration` green
- [x] 4.2 `cd ui && npm run typecheck && npm run build && npm run lint:js && npx wp-scripts test-unit-js` green
- [x] 4.3 `npx playwright test` — whole suite green (existing specs touched by the redesign updated)
- [x] 4.4 Visual comparison with the C1 harness for the 3.12 pairs at 1920×972, 1366×768, 1024, 820, 390 against `payments.png`, `payment-details.png`, `cash-payment.png`; review report, fix diffs, record remaining deviations in design.md "Known deviations" — composites in tests/visual/.output/compare/payments*
- [x] 4.5 Manual: upgrade a site with legacy payments (JSON `paid_at`/`amount_refunded`) → migrate → dashboard total unchanged and equal to Payments summary; roll `down()` and re-run `up()` — down()/up()/re-run on the c8 e2e site: 17 paid_at and 9000 refunded preserved; dashboard parity by integration test
- [ ] 4.6 `bin/make-pot.sh` run; `bin/build-release.sh` zip installs, activates, and Payments loads; uninstall leaves no `sb_payments` — not run: POT and release zip belong to C12
- [ ] 4.7 Code review (correctness + CLAUDE.md rules: no raw SQL outside QueryBuilder/migrations, no PHP 8 syntax, status constants, integer money, text domain) with findings fixed — follow-up for the lead review
- [x] 4.8 `openspec validate v8-payments --strict` passes
