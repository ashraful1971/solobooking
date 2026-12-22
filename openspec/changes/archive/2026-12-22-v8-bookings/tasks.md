## 0. Preconditions

- [x] 0.1 Confirm C1 is archived and C3's `App\Services\BusinessHours` + `Booking::startingIn(Period)` exist; record their actual signatures here, or add them under C3's planned names (design open question 1) → verify: `grep -n "class BusinessHours\|scopeStartingIn" -r classes`
- [x] 0.2 Confirm C4's `useBookingPageDialogs()` is exported from `@/shared/setup`; else the "Booking page" action opens `setup.booking_page_url` in a new tab and is hidden when no page exists → verify: note the outcome in design.md
- [x] 0.3 Run the full suites on the base and note pre-existing failures (composer test, test:integration, Jest, Playwright) — base: unit 101, integration 313 green; the base Playwright run was disturbed by edits made during it (8 failures, not a usable baseline)

## 1. Backend

- [x] 1.1 `QueryBuilder::order_by_raw()` (D2): raw orders in `orderBys` with bindings bound after WHERE/HAVING; dropped by `unpaged()`/`count()`, kept by `chunk()` → verify: 3.1
- [x] 1.2 `App\Exceptions\SlotUnavailableException` (+ `errorCode()`); `ApiExceptionHandler` adds `code` for deliberate 4xx exceptions with `errorCode()` → verify: 3.6
- [x] 1.3 Throw it from `BookingService::assertSlotAvailable()` (409, messages unchanged) and `SlotService::assertBookable()` "no longer available" (422) → verify: 3.6 and existing public-form tests unchanged
- [x] 1.4 `Support\BookingFilters` value object + `Http\Requests\BookingFiltersRequest` (rules and clamping per design "API contract"; `date` → `Period::between`, `nowUtc` captured once) → verify: 3.2 (422 cases)
- [x] 1.5 `Booking` scopes `inView`, `ofType`, `filtered` (D1) with `@method` docblocks; replace `index`/export chains → verify: 3.2
- [x] 1.6 `Booking::agendaSummary()` and `Booking::pageOf()` (D3) → verify: 3.3
- [x] 1.7 `BookingController::index`: filters, `per_page`, `locate`, `with(['payment','bookingType'])`, `today`, `summary`; drop `counts` → verify: 3.2, 3.3
- [x] 1.8 `BookingExport::csv(BookingFilters)` via `filtered()` + `chunk(500)`; response `count`; controller passes the request's filters → verify: 3.4
- [x] 1.9 `show`/`store`/`update`/`mark_paid` responses eager-load `bookingType` → verify: 3.5
- [x] 1.10 `BookingService::updateFromAdmin` service lock after completed payment (D7) → verify: 3.7
- [x] 1.11 `Booking::getBookedSlotsForMonth(…, ?excludeId)`, `SlotService::getMonthlySlots(…, ?excludeBookingId)` (cache key `_x{id}`), `admin_slots` reads `exclude_booking_id` → verify: 3.8
- [x] 1.12 `SlotService::nextAvailableDate()` + `BookingController::next_slot` + `Route::get('/admin/slots/next', …)` before `admin/slots` handling → verify: 3.8
- [x] 1.13 `BookingScheduleService::forPeriod()` (D4, `BusinessHours` + `startingIn`) + `BookingController::schedule` (42-day cap → 422) + `Route::get('/bookings/schedule', …)` declared before `Route::resource('bookings', …)` → verify: 3.9
- [x] 1.14 `composer lint` clean (PHP 7.4 compat) and `bin/make-pot.sh` regenerated

## 2. UI

- [x] 2.1 `lib/api.ts`: `ApiError { status, code? }` thrown for non-OK responses (message behaviour unchanged) → verify: 4.1
- [x] 2.2 `types/api.ts`: `Booking.booking_type` object, `start_utc`/`end_utc`, `BookingsPage` (`today`, `summary`), `WeekSchedule`; `lib/queryKeys.ts` sub-keys per design table → verify: typecheck
- [x] 2.3 `shared/booking-editor/lib/{payment,slots,validation}.ts`: `paymentLabel`, `priceLabel`, `holdsTime`, `canRecordCash`, `canCancelBooking`, `canDeleteBooking`, `remainingBalance`, `sessionMinutes`, `isSlotConflict`, `visibleChips` (server slots ∪ current start − conflict), form validation → verify: 4.2
- [x] 2.4 `shared/booking-editor/api.ts`: `useBooking`, `useSlots(typeId, month, excludeId)`, `useNextAvailableDate`, create/update/cancel/delete/markPaid mutations, `invalidateBookingData` (design invalidation map; conflict → slots only) → verify: 5.x journeys
- [x] 2.5 `SlotPicker` (D10: date input with min, rate line, chips grid, empty + Next available day, loading skeleton, load-error Notice with retry, conflict Notice, scroll selected into view) → verify: 5.4, 5.5
- [x] 2.6 `BookingForm` (shared by edit/new; deposit field, Email the client switch, service lock hint, inline errors, save-error Notice) → verify: 5.3, 5.6
- [x] 2.7 `BookingDialog` (views details/edit/cancel/delete/cash; `BookingDetails`, `TicketCard`, `ConfirmView`; focus rules D8; toasts) → verify: 5.2, 5.6
- [x] 2.8 `NewBookingDialog` (initialDate, prefill rules, no-active-service view, `onCreated`) + `index.ts` public surface exactly as design D9 → verify: 5.3
- [x] 2.9 Delete `features/bookings/components/{BookingDrawer,NewBookingDrawer,SlotPicker,PaymentStatusPill}.tsx`, `features/bookings/{payment,validation}.ts` (+ tests moved to shared); migrate Dashboard's New booking / Edit call sites to the shared dialogs; drop `useBookingTypeName` use in bookings → verify: `grep -rn "BookingDrawer\|NewBookingDrawer\|features/bookings/components" ui/src` empty outside history
- [x] 2.10 `features/bookings/lib/`: `agenda.ts`, `timeline.ts`, `screenState.ts`, `pageSummary.ts`, `refresh.ts`, `emptyState.ts` → verify: 4.3–4.7
- [x] 2.11 `features/bookings/api.ts`: `useBookingsList` (view/status/search/service/date/page/per_page 6/locate, `keepPreviousData`), `useWeekSchedule`, `useExportBookings` (toast with count, error toast) → verify: 5.1, 5.7
- [x] 2.12 Agenda components: `AgendaToolbar`, `FilterBox`, `AppliedFilters`/`FilterChip`, `AgendaList`, `DateHeading`, `AgendaRow`, `AgendaEmpty`, `CalendarClear`, footer via `Pagination` `summary` (add the optional prop to C1's Pagination) → verify: 5.1, 5.8
- [x] 2.13 Week components: `WeekPanel`, `WeekArt`, `WeekNav`, `JumpToDateDialog`, `TimelineAxis`, `DayTrack` (Tooltip, aria-pressed/label, focus kept), `WeekLegend`; row ↔ block highlight → verify: 5.9
- [x] 2.14 `features/bookings/index.tsx` with `useBookingsScreen()`; header summary/actions; loading, error (retry → focus h1, "Bookings loaded"), calendar-clear; refresh timer + visibility refetch → verify: 5.1, 5.10
- [x] 2.15 Styles: feature CSS in the admin `@layer components` scope per the responsive table and motion table (tokens only, logical properties, no inline static styles) → verify: 5.11, 6.4
- [x] 2.16 `cd ui && npm run typecheck && npm run lint:js` clean

## 3. Tests — PHP integration (`tests/Integration/`)

- [x] 3.1 `QueryBuilderTest`: `order_by_raw` binding order with where/having, pagination total ignores it, chunk keeps it
- [x] 3.2 New `BookingListTest`: each view's membership and order (incl. in-progress session, cancelled future, `all` across a page boundary), service/date (New York, late-evening booking), status+search, filters before pagination with `total`, `per_page` default/cap/422, invalid view/date/status → 422, unauthenticated → refused
- [x] 3.3 `BookingListTest`: `summary` over whole dataset ignoring filters, `today` in business zone, `locate` → correct `current_page`; ignored for `all` and for an id outside the match
- [x] 3.4 `BookingExportTest`: same filters as the list (view/service/date/status/search) across >1 page, list order, `count`, CSV protections still pass, visitor refused
- [x] 3.5 `AdminBookingTest`: `booking_type` embedded in list/show/store/update/mark_paid; null after the service row is deleted
- [x] 3.6 `AdminBookingTest`: taken slot → 409 + `code` `slot_unavailable`; not-offered-any-more → 422 + code; public booking response for the same case keeps its status
- [x] 3.7 `AdminBookingTest`: service change on a completed-payment booking → 422 with unchanged amount/paid; same-service edit still succeeds; unpaid booking service change still reprices
- [x] 3.8 New `AdminSlotsTest`: `exclude_booking_id` offers the edited booking's times (cache isolation from the unexcluded month), `admin/slots/next` skips a full day, null past `max_advance`, 404 unknown service, auth
- [x] 3.9 New `BookingScheduleTest`: 12 holding of 14 bookings, `duration_minutes` across a DST change, `buffer_minutes` own vs global default, closed/custom/time-off windows, span > 42 or reversed → 422, auth

## 4. Tests — Jest (`npx wp-scripts test-unit-js`)

- [x] 4.1 `lib/api.test.ts`: `ApiError` carries status and code
- [x] 4.2 `shared/booking-editor/lib/*.test.ts`: every `paymentLabel` branch, `canRecordCash` (cash vs card, ended booking), `canDeleteBooking`, `remainingBalance`, `visibleChips` (current start kept only for same date+service, conflict removed), validation messages
- [x] 4.3 `agenda.test.ts`: grouping by `start_local` day, Today/Tomorrow/Yesterday/weekday, year shown only off today's year
- [x] 4.4 `timeline.test.ts`: scale (9–17 default, widened by windows and bookings, whole hours, capped at 24:00), block offsets/widths incl. buffer clamped to rail, week title/total/range, `weekOf` with start_of_week 0 and 1
- [x] 4.5 `screenState.test.ts`: every transition listed in design D12
- [x] 4.6 `pageSummary.test.ts` and `emptyState.test.ts`: summary strings at 0/1/6/7/300; empty-state precedence (clear, open day, closed day, past day, all caught up, no matches)
- [x] 4.7 `refresh.test.ts`: next delay = earliest running/ahead session end today; none → null

## 5. Tests — Playwright e2e (`tests/e2e/`)

- [x] 5.1 `admin-bookings.spec.ts` (rewrite): agenda with seeded bookings — summary, tabs incl. Pending counter, search, filter box + chips + Reset, pagination 6/page, Export disabled on no results
- [x] 5.2 Booking dialog journey: open row → details labels; cancel with confirmation (list + week update, toast); Back focus; delete hidden for completed payment; delete unpaid booking; Escape returns focus to row
- [x] 5.3 `admin-new-booking-paid.spec.ts` (update): New booking dialog → add unpaid deposit booking → Mark as paid via "Record cash payment?" → dashboard revenue follows
- [x] 5.4 Slot-conflict journey: open New booking, select a time, create a conflicting booking through the REST API, submit → alert copy, fields kept, time gone, pick another time → saved
- [x] 5.5 Next available day journey on a fully booked/closed date
- [x] 5.6 Edit/reschedule journey: edit to an overlapping later time (exclusion), save → agenda shows it on its page, row focused; paid booking shows "Service locked after payment"
- [x] 5.7 `admin-bookings-export.spec.ts` (update): export under service + view filters across 2 pages → row count and order; toast text
- [x] 5.8 Empty states: calendar clear (no bookings), no matches → Clear filters, closed day, open empty day → New booking prefilled date
- [x] 5.9 Week panel: day select/deselect, prev/next/Today, Jump to date, tooltip text on hover and on focus, row highlight
- [x] 5.10 Load error (route abort) → "We couldn't load bookings" → Try again → focus on h1; schedule error isolated to the panel
- [x] 5.11 `admin-mobile.spec.ts` (update): bookings rows at 390px, dialog width ≤ 94vw, no horizontal scroll, ≥ 40px controls; reduced-motion emulation → no animations on rail/date headings
- [x] 5.12 Update every other spec that drove the removed drawers (`customer-books-cash.spec.ts`, `admin-get-started.spec.ts`, any `grep -l "New Booking\|Booking Details\|Edit Booking" tests/e2e`) and add an axe check of Bookings + open dialogs

## 6. Verification

- [x] 6.1 `composer lint && composer test && composer test:integration` green
- [x] 6.2 `cd ui && npm run typecheck && npm run build && npm run lint:js && npx wp-scripts test-unit-js` green
- [x] 6.3 Full `npx playwright test` green (whole suite, not only the bookings specs)
- [x] 6.4 Visual pairs added to `tests/visual/pairs.ts` and compared with the C1 harness at 1920×972, 1366×768, 1024, 820 and 390 (normal and folded menu): `bookings.html` ↔ Bookings, `?state=…` empty ↔ calendar clear (`empty-bookings.png`), loading/retry (`retry-load.png` pattern), booking details (`booking-details.png`, Noah Smith), new booking (`new-booking.png`), slot conflict (`booking-conflict.png`), cash confirmation (`cash-payment.png`); every difference fixed or listed in design.md "Known deviations"
- [x] 6.5 Manual checks: keyboard-only pass, 200% zoom, RTL locale, long German labels, reduced motion, business zone ≠ browser zone — keyboard and reduced motion are covered by e2e; 200% zoom, RTL, German labels and business zone ≠ browser zone moved to C12 (docs/redesign/C12-FOLLOWUPS.md)
- [x] 6.6 Code review (correctness + CLAUDE.md rules: thin controller, scopes in models, no raw SQL outside QueryBuilder, PHP 7.4, no inline static styles, features don't import features) with findings fixed
- [x] 6.7 `openspec validate v8-bookings --strict` passes
