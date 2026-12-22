## 0. Baseline

- [x] 0.1 Confirm C1 and C6 are implemented; if the C6 shared module (`@/shared/booking-editor`) differs from the proposal's assumption, note the real signatures at the top of this file and adapt 2.1 / 2.9 — C6 delivered `BookingDialog({ bookingId, booking?, onClose, onCloseAutoFocus? })` and `NewBookingDialog({ open, prefill?, onClose, onCreated?, onCloseAutoFocus? })` (dialogs); used as is
- [x] 0.2 `composer test:integration -- --filter ClientsTest` and `npx playwright test admin-clients` green before touching anything (record failures) — not recorded before the WIP commit (previous agent was stopped); both suites green at the end

## 1. Backend (PHP)

- [x] 1.1 `Booking::scopeClients`: add `MIN(start_local) AS first_booking` and `SUBSTRING(MAX(CONCAT(LPAD(id,12,'0'),name)),13) AS client_name` → verify: integration 3.1
- [x] 1.2 `Booking::CLIENT_SORTABLE` const and scopes `scopeReturning` (`having confirmed_count >= 2`), `scopeWithoutNextBooking` (`having next_booking IS NULL`), update `@method` docblocks → verify: 3.2
- [x] 1.3 `Booking::scopeClientDirectory( $search, $filter, $sort, $direction, $now )`: `clients($now)` + search (name/email/phone LIKE, digits-only phone via nested `REPLACE`) + filter + sort (`order_by_nulls_last` for `last|next`, `sort_by(..., CLIENT_SORTABLE)` otherwise; default `next` asc; tie-break `client_name ASC, latest_id DESC`) → verify: 3.2–3.5
- [x] 1.4 Remove `Booking::clientAggregates()` and `Booking::forClient()` (no callers remain after 1.6/1.7); `grep -rn "clientAggregates\|forClient" classes tests` empty
- [x] 1.5 `App/Http/Requests/ClientListRequest` (page, per_page 1–100, search ≤100, filter, sort, direction) and a profile rule (`email` required ≤254) → 422 via `ValidationException` → verify: 3.6
- [x] 1.6 `ClientService`: `list( array $params )` (`paginate`, hydrate newest-record name/phone/email with one `where_in('id')`, `returning` bool, `meta {clients, returning, today}`), `directory( array $params ): QueryBuilder` shared with export, `profile( string $email )` (aggregates via `clients()->where('email')`, history `with(['payment','bookingType'])` newest first max 500, `service_name`, `upcoming`, `truncated`, `rebookTypeId()`, `today`; not-found → 404) → verify: 3.1–3.4, 3.7
- [x] 1.7 `App/Services/ClientExport::csv( array $params )`: `chunk(500)`, rows via `Money::toDecimal`, dates `Y-m-d H:i`, `Csv::build`, returns `{filename, csv, count}`; translated header with currency → verify: 3.8
- [x] 1.8 `ClientController`: `index` (validated params), new `export`, new `profile`; remove `bookings`; `routes/api.php`: add `GET /clients/export`, `GET /clients/profile` inside the `AuthMiddleware` group, remove `/clients/bookings` → verify: 3.6, 3.9
- [x] 1.9 `composer lint` clean (PHP 7.4 compatibility, no raw SQL outside QueryBuilder/`select_raw`)

## 2. UI

- [x] 2.1 `types/api.ts`: `Client` (+`returning`), `ClientListMeta`, `ClientProfile`, `ClientProfileBooking` (`Booking` + `service_name`, `upcoming`); `queryKeys.clients` unchanged
- [x] 2.2 `features/clients/api.ts`: `useClients` (params, `keepPreviousData`, `refetchInterval` 60 s while visible), `useClientProfile( email )`, `useExportClients` (mutation → `downloadCsv`, toast "Exported %d client(s)", error toast); delete `useClientBookings`
- [x] 2.3 `features/clients/lib/`: `params.ts`, `sort.ts` (`nextSortState`), `selection.ts` (`resolveSelection`), `timeline.ts`, `bookingDate.ts`, `clientSince.ts` — pure, typed, no React
- [x] 2.4 Shared amendments: `Avatar` `size="xl"`; `CopyField` `variant="row"` + `icon` + dialog fallback; update the C1 inventory table in `v8-design-system/design.md` (or the archived copy's successor) with both → verify: typecheck, Jest 3.11 — inventory documented in design.md D8 / Reconciliation (the archived C1 folder is not edited here)
- [x] 2.5 `components/ClientRow.tsx` (button row, `aria-pressed`, `aria-controls`, responsive column classes), `BookingDateCell.tsx`, `ClientSortHeader.tsx`
- [x] 2.6 `components/ClientDirectory.tsx`: `FilterTabs` + `SearchField` (300 ms debounce) + sort header + rows + `Pagination` + loading/error/empty/no-results states (D5 copy)
- [x] 2.7 `components/ClientProfile.tsx` + `ProfileVisit.tsx` + `ProfileBanner`: portrait, name, since line, copy rows, three visits, **View all**, **Book again** (disabled until profile loaded), keyed by email for re-triggered motion, error state with Retry
- [x] 2.8 `components/ClientHistoryDialog.tsx`: identity + total paid, full list with price and "paid" lines, `truncated` notice, responsive rows
- [x] 2.9 Wire `@/shared/booking-editor`: `BookingDrawer` for visits (history dialog closes first, focus return rules D11), `NewBookingDrawer` for **New booking** (empty) and **Book again** (`prefill {name,email,phone?,booking_type_id: rebook_booking_type_id}`, never notes); `onCreated` → select that email, filter All, clear search, page 1 (add `onCreated` to the shared module if absent)
- [x] 2.10 `index.tsx`: `PageLayout` (title, `PageMark clients`, live summary "%d clients · %d returning", Export CSV disabled when `total` is 0, New booking), page state + reset rules (D6), 404 fallback to first row, last-page fallback when a refetch returns no rows, `scrollIntoView` ≤ 1000 px honouring reduced motion
- [x] 2.11 Styles: tokens/Tailwind utilities only (no static inline styles; logical properties), V8 breakpoints from design D9 (`max-[1251px]`, `min-[1001px]:max-[1155px]`, `max-[851px]`, `max-[631px]`, `max-[376px]`, `short`), motion per D10; delete old `ClientDrawer.tsx` and its legacy `.sb-table*`/`.sb-count-*` usages (`grep -rn "sb-count-short" ui/src tests` empty after 4.x updates)
- [x] 2.12 i18n: every string through `__`/`_n`/`sprintf` with translator comments; `bin/make-pot.sh` includes them — `languages/solo-booking.pot` not regenerated here (owned by C12)

## 3. Tests — PHP and Jest

- [x] 3.1 `ClientsTest`: update `test_bookings_group_by_email…` / `test_results_are_paginated` to the new default order and `per_page`; add: `first_booking`, newest-record `client_name` sorting (older name `Zed`, newest `Amy`), expired excluded from counts/paid/first
- [x] 3.2 `ClientsTest`: filters — `returning` (2 approved vs approved+cancelled), `unbooked` (future approved vs past only vs future cancelled only vs future pending), combined with search; `total` and `meta` counts unfiltered; filter applied before pagination across pages
- [x] 3.3 `ClientsTest`: sorting — each key asc/desc, nulls last both directions for `last`/`next`, default order, tie-break stability across pages (no repeats/skips with equal counts), sort before pagination with `total`
- [x] 3.4 `ClientsTest`: search — name/email/phone of any booking, digits-only phone vs `(555) 010-1`, `%`/`_` escaped, blank search ignored
- [x] 3.5 `ClientsTest`: `per_page` 7 and 100 honoured; page past the end returns empty with `total`; `meta.today` equals business-local date in a non-UTC business zone
- [x] 3.6 `ClientsTest`: 422 for `per_page` 0/101, unknown `sort`/`filter`/`direction`, missing profile `email`; anonymous and subscriber refused on list, profile and export (no `success` key)
- [x] 3.7 `ClientsTest`: profile — case-insensitive email, newest first, payment + `service_name` + `upcoming` flags, `rebook_booking_type_id` (last past > next > newest; cancelled ignored for last/next), 404 for expired-only/unknown, 500 cap sets `truncated`
- [x] 3.8 New `ClientsExportTest`: full match across pages in list order, same rows as list `total`, BOM + CRLF, header + currency, money `120.50`, dates `Y-m-d H:i`, formula-injection cells (`=`, `+`, `-`, `@`, tab), filename, `count`, empty match yields header only, expired excluded
- [x] 3.9 Route registration test: `/clients/bookings` is gone (404), `/clients/export` and `/clients/profile` exist
- [x] 3.10 `tests/Unit`: none required (no new pure PHP helper); skip if `scopeClientDirectory` is covered by 3.2–3.4
- [x] 3.11 Jest `features/clients/lib/*.test.ts`: `nextSortState` (V8 directions), `resolveSelection` (first row, keep, reset reasons, 404), `timeline` (upcoming asc then others newest first, top 3), `bookingDateCell` (today/tomorrow/date, year only if different, null), `clientSince` (since vs future first booking, locale month-year, RTL locale string), `listParams`/`exportParams` (defaults omitted)
- [x] 3.12 Jest for amended atoms: `CopyField` row (copied state timing with fake timers, fallback opens dialog, accessible name), `Avatar` xl tone stable from seed

## 4. Tests — e2e (`tests/e2e/admin-clients.spec.ts`, rewritten)

- [x] 4.1 Extend `tests/e2e/support/wp.ts` `seedBooking` with an options object (name, phone, status, service, price, paid amount, notes) — backwards compatible for other specs
- [x] 4.2 Journey: same email different case → one client; search by email, name and digits-only phone; profile shows both bookings newest first (replaces the old drawer assertions)
- [x] 4.3 Journey: filters Returning / No next booking (+ search), pager text "1–7 of N clients" and "1 / M", page change selects first row, filter change resets page
- [x] 4.4 Journey: sorting — default Next booking ascending (indicator + accessible name), toggle, Total paid starts descending, order spans pages, nulls last
- [x] 4.5 Journey: profile — copy email (grant clipboard permission; toast + check), clipboard denied → fallback dialog with selected input, Esc returns focus; phone row absent for phoneless client
- [x] 4.6 Journey: history — "View all" dialog lists all bookings with price vs "paid" amounts and total paid; open an appointment opens the booking drawer; close returns focus
- [x] 4.7 Journey: Book again — prefilled contact + last active service, date/time empty, notes empty (earlier booking had notes); hidden service falls back to first active; create → client selected, filter All, search cleared; header New booking empty drawer
- [x] 4.8 Journey: export — `waitForEvent('download')`, CSV equals filter+search across pages, BOM/header, formula-injection name, disabled when no match, failure (route 500) toast
- [x] 4.9 States: loading skeleton (delayed route), load error + Retry (intercept 500 then pass), "No clients yet" (fresh reset) with New booking, "No matching clients" + Clear filters, profile error + Retry
- [x] 4.10 Responsive: 1366 all columns + side profile; 1024 Last booking hidden, phone under name; 820 stacked profile + scroll into view; 390 and 375 columns, no horizontal overflow (`expectNoHorizontalOverflow`), history dialog inside viewport, ≥40px controls at 390
- [x] 4.11 Motion/keyboard: reduced motion (`page.emulateMedia`) → `animation-name: none` on portrait/name/visits; keyboard-only run through filter → sort → row → View all → Esc with focus return; Returning tooltip on focus
- [x] 4.12 Update every other spec that touches Clients selectors (`.sb-table-row`, `.sb-count-short`, "Client Details" drawer) — `grep -rn "Client Details\|sb-count-short" tests` empty; list files changed here when done — only `tests/e2e/admin-clients.spec.ts` and `tests/visual` touched Clients selectors; legacy `.sb-count-*` rules removed from `legacy.css`

## 5. Verification

- [x] 5.1 `composer lint && composer test && composer test:integration` green
- [x] 5.2 `cd ui && npm run typecheck && npm run build && npm run lint:js && npx wp-scripts test-unit-js` green
- [x] 5.3 Whole Playwright suite green: `npx playwright test`
- [x] 5.4 Performance gate: seed 20 000 bookings / 5 000 clients on the CI MySQL; list, filter, sort < 500 ms, export < 5 s; `EXPLAIN` recorded in design.md; add the `email_key` migration only if the gate fails — passed, numbers in design.md "Verification notes"
- [x] 5.5 Verify `paid_amount` stays net after partial refunds (`StripeWebhookHandler` refund path) so "Total paid" is correct; if not, record the gap and fix in this change — gap recorded, not fixed here: `total_paid` is gross of refunds until C8 (D11, refund accounting) lands; the lead nets it after merging C8
- [x] 5.6 Visual comparison with the C1 harness (`tests/visual`): add pairs `clients` (↔ `clients.html`, `clients.png`), `clients-history` (↔ `client-history.png`, dialog open), `clients-rebooking` (↔ `client-rebooking.png`, Book again open) at 1920×972, 1366×768, 1024, 820, 390; review the composites, fix real differences, record the rest under "Known deviations from V8" in design.md
- [x] 5.7 `grep -rn "clients/bookings\|ClientDrawer\|useClientBookings" classes ui/src tests` empty; no static inline `style` in new feature code; every CSS rule layered (C1 rule)
- [x] 5.8 Code review pass (correctness + CLAUDE.md: thin controller, no raw SQL outside QueryBuilder, PHP 7.4, text domain, constants not raw strings for `BookingStatus`) and fix findings
- [x] 5.9 `openspec validate v8-clients --strict` passes; sync delta into `openspec/specs/admin-clients` on archive
