## Why

The Bookings screen is the owner's daily agenda, and today it is a status-tab table with a side
drawer: no upcoming/past split, no day grouping, no week overview, no service or date filters, and
the server can only filter by status and search (docs/redesign/V8-AUDIT.md §5). Coast V8 replaces it
with an agenda grouped by business-local day, a week timeline that shows booked, pending and buffer
time, centred booking dialogs and a slot picker that recovers from a just-taken time. Those need
server-side views, filters, ordering and a full-week schedule read that the current API lacks. The
booking dialogs are reused by Dashboard (C3), Clients (C7) and Payments (C8), so they move to a
shared module with a defined API.

## What Changes

- **Server — list**: `GET bookings` gains `view` (upcoming | pending | past | all, relative to now
  UTC), `booking_type_id`, `date` (one business-local day → UTC bounds via `Support\Period`),
  `per_page` (default 10, capped at 100) and `locate` (return the page that contains a booking). The
  order is decided by the view and applied before pagination; `total` covers the full match. The
  response adds `today` (business-local date) and `summary` {upcoming, today, pending, all} over the
  whole dataset, and every booking embeds its `booking_type`. **BREAKING (API)**: the old
  `counts`-by-status object is replaced by `summary`.
- **Server — export**: `GET bookings/export` accepts the same filters through the same model scope
  and writes rows in the list's order; the response adds `count`. CSV protections are unchanged.
- **Server — schedule**: new `GET bookings/schedule?from=&to=` (≤ 42 local days): every
  slot-holding booking in the range with duration and effective buffer, plus each day's working
  windows (weekly hours, custom hours replace them, time off subtracts), independent of the list.
- **Server — slots**: `GET admin/slots` accepts `exclude_booking_id` so an edited booking does not
  block its own times; new `GET admin/slots/next` returns the next date with an open time inside
  the booking window.
- **Server — rules**: slot conflicts carry `code: "slot_unavailable"` in the error JSON (statuses
  unchanged); an admin edit cannot change the service of a booking whose payment is completed (422).
- **Query layer**: `QueryBuilder::order_by_raw()` (bound, developer-written ORDER BY expression)
  for the "All" view's upcoming-first ordering; booking scopes `filtered`, `inView`, `ofType`
  (plus C3's `startingIn(Period)`), `Booking::agendaSummary()` and `Booking::pageOf()`. Working
  windows come from C3's `BusinessHours` service; nothing re-implements them.
- **UI — Bookings screen** (`features/bookings`): V8 header ("N upcoming · M today", Export CSV, New
  booking), view tabs with the pending counter, search, inline filter box (Service, Status, Date)
  with removable chips, agenda grouped by day ("Today", "Tomorrow", "Yesterday", weekday), rows
  (time + minutes, avatar, client + service, status, price/Free, chevron), six per page with
  "1–6 of 10 bookings"; week panel ("This week · 12 bookings · 9h 45m", date range with Jump to
  date, previous/Today/next, seven day tracks on an hours axis with booked/pending/buffer blocks,
  counts, closed days, hover/focus tips, select a day to filter the agenda, legend); calendar-clear,
  no-results, closed-day, all-caught-up, loading and retry states; V8 responsive layout and motion.
- **UI — shared booking editor** (`ui/src/shared/booking-editor/`): `BookingDialog` (details,
  edit, cancel/delete/cash confirmations), `NewBookingDialog` (new booking, optional prefill and
  initial date),
  `SlotPicker` (date + time chips + next available day + conflict recovery), mutation hooks,
  payment/price helpers and the invalidation map. Replaces `BookingDrawer`, `NewBookingDrawer`,
  `SlotPicker`, `PaymentStatusPill` and the drawer's status select. Dashboard's "New booking" and
  calendar "Edit" move to the shared dialogs.

## Non-goals

- Confirm booking / manual approval (decision D1: no confirm endpoint; pending = card checkout).
- Column sorting, multi-day date ranges, or a `sort` request parameter (V8 has none on this screen).
- Changing the slot grid (server slots step by duration + buffer; V8's 15-minute grid is a mock).
- Re-timing an edited booking to its historical duration (the server always uses the service's
  current duration — CLAUDE.md timezone rule).
- Recording a payment when an edit changes the service (the update endpoint never creates payments).
- Customer self-reschedule, calendar grid view, Google Calendar (deferred).
- Booking-page manager itself (C4); this change only opens it.

## Impact

- **PHP**: `Core/QueryBuilder` (`order_by_raw`), `Core/ApiExceptionHandler` (error `code`),
  new `App/Exceptions/SlotUnavailableException`, `App/Models/Booking` (scopes, `agendaSummary`,
  `pageOf`, `getBookedSlotsForMonth` exclusion), new `Support/BookingFilters`, new
  `App/Http/Requests/BookingFiltersRequest`, `App/Http/Controllers/BookingController`
  (`index`, `export`, `schedule`, `admin_slots`, `next_slot`, `show/store/update` embed type),
  `App/Services/BookingExport`, `App/Services/SlotService` (exclusion, `nextAvailableDate`), new
  `App/Services/BookingScheduleService` (uses C3's `BusinessHours`), `App/Services/BookingService`
  (service lock, conflict exception), `routes/api.php` (two GET routes).
- **UI**: `features/bookings/**` rewritten; new `ui/src/shared/booking-editor/**`;
  `features/dashboard/index.tsx` call site; `lib/api.ts` (`ApiError` with `status`/`code`);
  `lib/queryKeys.ts`; `types/api.ts`. Removes `features/bookings/components/*`,
  `features/bookings/payment.ts`, `features/bookings/validation.ts`. Uses C1 inventory only, plus
  feature components listed in design.md.
- **Tests**: PHP integration (list views/filters/totals/order/locate/auth, schedule, export parity,
  slots exclusion/next, service lock, error code, `order_by_raw`), Jest (agenda grouping, timeline
  scale/blocks, payment labels, page summary, refresh timer, conflict detection), Playwright
  (new journeys; `admin-bookings`, `admin-bookings-export`, `admin-new-booking-paid`,
  `admin-mobile`, `customer-books-cash` and any spec driving the old drawers updated), visual pairs.
- **Migrations / uninstall**: none (no schema change; no new options, meta, cron or transients
  beyond the existing slot cache keys, which already expire).

## V8 reference implemented

`bookings.html`, `bookings.js`, `booking-editor.js`, `schedule.js` (status labels, holds-time and
upcoming rules), `bookings.css`, `admin.js` (Bookings empty/loading/retry panels); checkpoints
`bookings.png`, `booking-details.png`, `new-booking.png`, `booking-conflict.png`,
`empty-bookings.png`, `retry-load.png` (Bookings variant), `save-failed.png` (pattern for in-dialog
save errors), `cash-payment.png`.

## Depends on

- **C1 `v8-design-system`** (tokens, fonts, `PageLayout`, Dialog/ConfirmDialog, FilterTabs,
  SearchField, StatusBadge, Avatar, Pagination, Tooltip, Notice, state views, artwork, motion).
- **C2 `eloquent-query-layer`** (scopes, `when()`, `where_group`, `where_range`, `paginate` totals,
  `chunk`, `select_raw`, `Support\Period`).
- **C3 `v8-dashboard`**: `App\Services\BusinessHours` (per-day working windows), the
  `Booking::startingIn(Period)` scope, and the dashboard call sites this change migrates.
- **C4 `v8-onboarding`** only for the "Booking page" button of the calendar-clear state (opens its
  `BookingPageDialog` via `useBookingPageDialogs()` from `@/shared/setup`).
