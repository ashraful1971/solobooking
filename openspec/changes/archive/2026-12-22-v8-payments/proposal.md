## Why

The Payments screen is a bare table of transaction ids (`GET payments` = `Payment::query()->paginate()`):
no client, service or appointment, no period, filters, search, sorting, totals, chart, cash worklist,
details or export. V8 turns it into the owner's money screen: what was received in a period, by
which method, what cash is still to collect, and the booking behind every payment.

Two data gaps block it (V8-AUDIT §7):

1. `Payment` has no link to its booking (`sb_bookings.payment_id` points one way).
2. The moment money was received (`data.paid_at`) and the refunded amount (`data.amount_refunded`)
   live inside a JSON column, so period filtering, sorting and summing cannot run in SQL.
   Decision **D11** adds real `paid_at` and `refunded_amount` columns.

## What Changes

- **Migration** (D11): `sb_payments.paid_at` (UTC datetime, nullable, indexed) and
  `refunded_amount` (bigint minor units, default 0); backfilled from the JSON `data` column;
  every writer (`StripeWebhookHandler`, `BookingService::createFromAdmin/markPaid`) sets the columns.
- **Model layer**: `Payment::booking()` (`hasOne`, new `Relation::HAS_ONE`, usable by `with()` and
  `where_has()`), payment scopes (`inPeriod`, `state`, `received`, `cashToCollect`, `matching`,
  `forList`), one shared definition of "net receipts" used by Payments **and** the Dashboard.
- **API** (all `manage_options` + nonce): `GET payments` (period, status, method, search, sort,
  `per_page`, bucket range; booking/client/service details eager-loaded; filtered totals),
  `GET payments/summary` (period total + count, method totals, chart buckets, status counts,
  cash to collect), `GET payments/export` (same filters, every matching row, spreadsheet-safe CSV).
  No charge/refund actions; `DELETE` stays absent.
- **UI** (`features/payments/`): V8 header ("Nov 17 – Dec 16, 2026 · 18 payments", period menu with
  custom dates, Export CSV), All/Paid/Pending(count)/Refunded/Failed tabs, search, sortable list,
  pagination, "Payments received" panel with artwork, Activity bar chart (click a bar → payments
  behind it), method totals (click → filter), chips for active filters, **Cash to collect** panel,
  payment-details dialog with copyable reference, **View booking** (shared booking dialog) and
  **Mark as paid** (confirmation step, existing `POST bookings/{id}/mark_paid`), empty / no-match /
  loading / error states, responsive layout and motion per V8.
- Dashboard receipts switch to the same `Payment::received()` scope and the new columns.

## Non-goals

- Charging, refunding or editing payments; payment deletion (audit trail).
- Currency conversion, Stripe balance/payout reporting, multi-currency totals.
- A manual-approval ("Confirm booking") flow — D1; Mark as paid is the only owner action.
- The optional plugin top bar variant (`payments-topbar.png`) — D5.
- Server-side sorting by localized status labels or by method label (see Known deviations).
- Saving the selected period/filters across visits or in the URL (V8 keeps them in the tab).

## Impact

- **PHP**: new `Migrations/AddPaymentReceiptColumns`, `App/Models/Payment` (relation, scopes),
  `App/Models/Model` + `Models/Relation` (`hasOne`), `Core/QueryBuilder` (`where_has` accepts
  `hasOne`), `Support/Period` (optional day cap), `Support/Series` (`buckets`),
  `App/Services/{PaymentReport (new), StripeWebhookHandler, BookingService, DashboardService,
  TimezoneService (utcToLocal)}`, `App/Http/Controllers/PaymentController`,
  `App/Http/Requests/PaymentFiltersRequest` (new), `routes/api.php` (two GET routes),
  `solo-booking.php` (migration appended last).
- **UI**: `features/payments/**` rewritten; new shared atoms/molecules listed in design.md
  (`ArtworkBanner` only if C6 did not add one); `lib/downloadCsv.ts` if not yet extracted;
  `types/api.ts`, `lib/queryKeys.ts`. Uses the C1 inventory otherwise.
- **Tests**: PHP unit (Series buckets, Period cap, utcToLocal), PHP integration (migration up/down
  + backfill, writers, every endpoint incl. auth, filters-before-pagination, totals, export parity,
  dashboard parity, mark-paid eligibility parity), Jest (filter state, params, chart, dates),
  Playwright (new journeys, `admin-mobile` payments test updated), visual pairs.
- **Migrations / uninstall**: one additive migration (idempotent, `down()` restores the JSON keys).
  Uninstall already drops `sb_payments` (columns and index go with it) — verified by test, no
  `uninstall.php` change. No new options, user meta, cron hooks or transients.

## V8 reference implemented

`payments.html`, `payments.js`, `payments.css` (+ shared `style.css`, `motion.css`, `bookings.css`
list/grid rules it extends) and checkpoints `payments.png`, `payment-details.png`,
`cash-payment.png` (pending-cash details with Mark as paid; the confirmation step's copy comes from
`booking-editor.js` `confirmCash`). `payments-topbar.png` is **not built** (D5).

## Depends on

- **C1 `v8-design-system`**: tokens, `PageLayout`/`PageHeader`/`PageMark`, `FilterTabs`,
  `CountBadge`, `SearchField`, `StatusBadge`, `Avatar`, `Panel`, `SectionHeading`, `Menu`, `Dialog`,
  `FormField`, `Input`, `Tooltip`, `Pagination`, `Notice`, state views, `Skeleton`, `Icon`, motion.
- **C2 `eloquent-query-layer`** (archived): scopes, `when`, `where_group`, `where_range`, `select_raw`,
  `paginate` totals, `chunk`, `Support\Period`/`Series`.
- **C6 `v8-bookings`**: `ui/src/shared/booking-editor/` (`BookingDialog` for View booking and the
  cash-confirmation/invalidation hooks). Authored in parallel; the contract assumed here is in
  design.md "Dependency contract" and task 0.2 reconciles it.
- **C3 `v8-dashboard`** adds the `last_month` preset to `Support\Period`; this change needs it too
  (task 0.3: add it identically if C3 has not landed).
