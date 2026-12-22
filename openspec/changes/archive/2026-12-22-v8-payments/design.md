## Context

- `PaymentController::index` = `Payment::query()->paginate()`; `Payment` has `amount, method,
  transaction_id, status, data(json)`. The link to a booking is `Booking.payment_id` (FK, indexed).
  Statuses: `pending|completed|rejected|refunded`; methods `stripe|cash` (`PaymentStatus`,
  `PaymentMethod`). `amount` is what is payable now (the deposit, or the full price); the service
  price is `bookings.amount`.
- When money is received the writers store `data.paid_at` (`StripeWebhookHandler::applyIntent` merges
  it into the intent JSON; `BookingService::markPaid` replaces `data`; `createFromAdmin` for paid).
  A partial refund stores `data.amount_refunded` (`recordRefund`); a full refund sets status
  `refunded` and keeps `paid_at`. `DashboardService::trends()` reads both from JSON and falls back
  to `updated_at` for legacy rows.
- D1: cash bookings are `approved` with a `pending` payment; `pending` bookings are card checkouts
  in flight. `BookingService::markPaid` refuses terminal bookings, non-pending payments and card.
- The query layer (C2) has no JOIN API; relations exist as `belongsTo`/`hasMany`, and `where_has`
  compiles a correlated `EXISTS` over `hasMany`.

## Goals / Non-Goals

**Goals:** one shared definition of "net receipts"; every list/summary/export number computed in SQL
over the whole period before pagination; the screen matches V8 pixel and behaviour; nothing
duplicated between list, export and dashboard.
**Non-Goals:** see proposal.

## Decisions

### D1. Real columns `paid_at` and `refunded_amount` (decision log D11)

`sb_payments` gains `paid_at datetime NULL` + `KEY idx_paid_at (paid_at)` and
`refunded_amount bigint NOT NULL DEFAULT 0`. `CreatePaymentsTable` is updated to the final schema
(fresh installs; its `dbDelta` also adds the columns on upgrade, because migrations re-run when the
version changes). New migration `AddPaymentReceiptColumns`, appended **last** in `solo-booking.php`:

- `up()`: if a column/index is missing, add it with a guarded `ALTER` (information_schema check, as
  `AddBookingSelfServiceColumns`); then backfill, each statement guarded so re-runs change nothing:
  - `paid_at = data.paid_at` where `paid_at IS NULL` and the JSON key exists
    (`JSON_UNQUOTE(JSON_EXTRACT(data,'$.paid_at'))`);
  - `paid_at = updated_at` where `status = 'completed' AND paid_at IS NULL` (the dashboard's
    existing fallback, so history does not move);
  - `refunded_amount = CAST(JSON_EXTRACT(data,'$.amount_refunded') AS UNSIGNED)` where
    `refunded_amount = 0` and the key is > 0.
  The JSON is left untouched.
- `down()`: write the two values back into `data` (`JSON_SET(COALESCE(data, JSON_OBJECT()), …)`) for
  rows where the column is set, then drop the index and columns (guarded) — rollback loses nothing.
- Uninstall: the table is dropped by `uninstall.php`; a test asserts the table (hence the columns)
  is gone. No other persisted artefact is introduced.

**Writers** (columns are authoritative; `data` keeps only the gateway payload):
`applyIntent` sets `paid_at` in `$received` (and `data` = the intent without the synthetic key);
`recordRefund` sets `refunded_amount` (partial) and leaves status `completed`; a full refund sets
status `refunded` and `refunded_amount = amount`; `markPaid` and `createFromAdmin(paid)` set
`paid_at` and no longer overwrite `data`. `Payment::$fillable` gains both columns; `$casts`:
`refunded_amount => int`.

*Rejected:* a MySQL generated column over the JSON (needs 5.7.6+/MariaDB differences, cannot be
backfilled from `updated_at`, awkward with `dbDelta`); keeping JSON and filtering with
`JSON_EXTRACT` (no index, cannot sort or `SUM` portably); dual-writing JSON and columns (two
sources of truth drift).

**Refunds (final, recorded in CONTRACTS.md "Refunds"):** `refunded_amount` is the one record of a
refund. `bookings.paid_amount` is always net: inside the locked `recordRefund` callback, after the
payment update, every booking of that payment gets `paid_amount = netAmount()` of the fresh payment
(0 after a full refund, `amount - refunded_amount` after a partial one; a late partial event after a
full refund keeps 0). `up()` back-fills the same rule (`refunded` → `refunded_amount = amount` even
when the JSON held a partial amount; bookings of refunded payments → net). Every back-fill in `up()`
and `down()` sets `updated_at = updated_at` so the `ON UPDATE` timestamp does not move. No screen
subtracts `refunded_amount` from `paid_amount`: Payments and the dashboard use `netAmount()` over
`Payment::receivedIn( $period )` (receipt time `paid_at` only, no `created_at` fallback — the
migration back-fills `paid_at` for every completed/refunded row); Clients, the bookings export and the
mailer use `paid_amount`. `inPeriod()` (effective date, with the fallback) stays for the list, counts
and cash panel, where pending/failed rows have no `paid_at` by design.

### D2. `Payment` relations, "effective date" and net receipts live in the model

- New `Relation::HAS_ONE` and `Model::hasOne( $related, $foreignKey, $localKey = 'id' )`;
  `loadRelations` sets the first related record or `null`; `QueryBuilder::relationSubquery` accepts
  `hasOne` for `where_has` / `where_doesnt_have` (`with_count` stays `hasMany` only).
  `Payment::booking()` = `hasOne( Booking::class, 'payment_id' )`; `Booking.payment()` is unchanged.
  The schema allows several bookings per payment id in theory; the code creates exactly one, and the
  list shows the first by id.
- **Effective date** of a payment = `COALESCE( paid_at, created_at )` (UTC): receipt time for
  paid/refunded, creation time for pending/failed — V8's "time of receipt for paid records and
  creation time for pending attempts". Business-local "day" comes from `Support\Period`.
- **Net receipts** = status `completed`, `amount - refunded_amount`; `refunded` (fully) and
  `rejected` excluded. Defined once as `Payment::scopeReceived()` + `Payment::netAmount()`.
  `DashboardService::trends()` is changed to
  `Payment::query()->received()->where_range( 'paid_at', ...$period->bounds() )` bucketed by
  `paid_at` — same basis as the Payments summary (a parity test asserts equal totals).
- **State** (what the UI shows): `completed→completed`, `refunded→refunded`, `rejected→rejected`,
  `pending→pending` when its booking holds a slot (`approved|pending`), else `closed` (payment left
  on a cancelled/expired/rejected booking, or orphaned). `scopeState( $state )` implements the five
  values in SQL (`where_has( 'booking', fn ( $q ) => $q->holdingSlot() )` /
  `where_doesnt_have`), `PaymentReport::present()` derives the same value in PHP for returned rows.
- `scopeCashToCollect( $nowUtc )` = `pending` + `method = cash` + booking holds a slot **and has not
  ended** (`end_utc > now`). Past appointments with uncollected cash are the dashboard's "Needs
  attention" (D1), not this panel; they stay visible in the Pending tab.
- Scopes (all on `Payment`, chainable, no raw SQL in services): `inPeriod( Period )` (grouped
  `paid_at` in range OR `paid_at IS NULL` and `created_at` in range, half-open UTC bounds),
  `received()`, `state( string )`, `method( string )`, `matching( string )`, `cashToCollect( string )`,
  `forList()` (selects `table.*` plus aliases `COALESCE(paid_at, created_at) AS occurred_at`,
  `(SELECT name FROM bookings WHERE payment_id = payments.id LIMIT 1) AS client_name` and
  `… start_utc … AS appointment_utc` through `select_raw`, and `with( 'booking' )`; `PaymentReport` then loads the bookings' types with one
  `Model::loadRelations( $bookings, array( 'bookingType' ) )` call), `$sortable` =
  `date → occurred_at`, `client → client_name`, `method → method`, `status → status`,
  `amount → amount` (aliases are legal in `ORDER BY`; `paginate()` counts without them).
- `matching( $term )`: `where_group` of `transaction_id LIKE`, `id IN ( payment_id of bookings that
  match Booking::matching( $term ) )` (client name/email/phone, service name) and, when the term is
  `P-<n>` or all digits, `id = n` (the cash "reference"). This is the same id-list technique
  `Booking::scopeMatching` uses for service names; an `OR EXISTS` builder API was rejected (YAGNI).
  Searching "card"/"cash" does not match method names (use the method filter) — known deviation.

*Rejected:* a join model / `PaymentQuery` class (CLAUDE.md: scopes on the model, no repository);
`JOIN` support in the builder (every need is a correlated sub-select); storing client/service
snapshots on the payment (duplicates booking data).

### D3. Period handling

`Support\Period::fromInput` resolves the period: `period` preset (`today, last_7_days, last_30_days,
this_month, last_month` — `last_month` is added by C3, or by task 0.3 identically if C3 is not
merged), else `from` + `to`, else `last_30_days`. `period=all` is handled by `PaymentReport`:
first local date of the earliest effective date (or today when there are no payments) through
today. Only that call lifts the 366-day cap, through a new optional argument
`Period::between( $start, $end, $tz, ?int $maxDays = null )` (default = `MAX_DAYS`); user-supplied
custom ranges keep the cap. `from`/`to` must both be present, else 422.

*Rejected:* clamping "All time" to 366 days under that label (misleading totals); a second Period
class.

### D4. Chart buckets and totals come from the server

`Support\Series::buckets( array $byDay, int $maxBuckets = 16 ): array{ step: int, buckets: array<
array{start:string,end:string,amount:int}> }` folds a zero-filled day map into consecutive buckets of
`step = ceil( days / maxBuckets )` days (last bucket may be shorter) — V8's rule. `PaymentReport`:
`Series::byDay( $period, $receivedRows, fn ( $p ) => $p->paid_at, fn ( $p ) => $p->netAmount() )`
over `Payment::query()->received()->inPeriod( $period )->select( amount, refunded_amount, paid_at )`
(business-local days, PHP bucketing — no `CONVERT_TZ`, per C2 D9). Method totals and counts:
`received()->inPeriod()->select_raw( 'method, SUM(amount - refunded_amount) AS net, COUNT(*) AS payments' )->group_by( 'method' )`.
Status counts: `countBy( 'status' )` over `inPeriod()` plus one `state( 'pending' )` count to split
pending from closed.

### D5. API contract

All routes are inside the existing `AuthMiddleware` group (`manage_options` + nonce); anonymous or
non-admin → 401/403 as the other admin routes. Errors use the existing `ValidationException` → 422
`{ success:false, message }`.

**Shared filter parameters** (`PaymentFiltersRequest`, used by the three GETs):

| Param | Rule | Default |
|---|---|---|
| `period` | `today\|last_7_days\|last_30_days\|this_month\|last_month\|all` | — |
| `from`, `to` | `Y-m-d` real dates, both or neither, `to ≥ from`, span ≤ 366 days, used when `period` absent | `last_30_days` |
| `status` | `all\|completed\|pending\|refunded\|rejected\|closed` | `all` |
| `method` | `''\|stripe\|cash` | `''` |
| `search` | string, trimmed, ≤ 100 chars | `''` |

**`GET /payments`** adds `page` (int ≥ 1, default 1), `per_page` (int 1–100, default 10, out of range
→ clamped, non-numeric → default), `sort` ∈ `date|client|method|status|amount` (unknown → `date`),
`direction` ∈ `asc|desc` (default `desc`; every sort ends with `id` in the same direction).
Response `data` (paginate envelope + extras):

```
{ results: PaymentRow[], count, total, limit, current_page, has_more,
  today: "YYYY-MM-DD" }                       // business-local today (for Today/Yesterday labels)

PaymentRow {
  id: int, amount: int, refunded_amount: int, received_amount: int,   // received = completed ? max(0, amount-refunded) : 0
  method: "stripe"|"cash", status: "pending"|"completed"|"rejected"|"refunded",
  state: "pending"|"completed"|"rejected"|"refunded"|"closed",
  transaction_id: string|null, reference: string,                      // transaction_id ?? "P-<id>"
  paid_at: string|null, created_at: string,                            // UTC "Y-m-d H:i:s"
  occurred_at: string, occurred_local: string,                         // effective date, UTC and business-local
  is_deposit: bool,                                                    // booking && amount < booking.amount
  can_mark_paid: bool,                                                 // mirrors BookingService::markPaid
  booking: null | { id, name, email, phone, status, amount, paid_amount, start_local, end_local,
                    booking_type_id, service: string|null }
}
```
`data` omitted fields (`data` JSON, secrets) are never returned. A payment with no booking returns
`booking: null`, `state` `closed` when pending, `is_deposit: false`.

**`GET /payments/summary`** (shared filters except `status`, `method`, `search` are ignored) →
```
{ period: { start, end, days, today },
  has_any: bool,                                       // any payment ever (drives the "No payments yet" screen)
  received: { amount: int, count: int },               // net, whole period
  methods:  { stripe: { amount, count }, cash: { amount, count } },
  chart:    { step: int, buckets: [ { start, end, amount } ] },   // ≤ 16, zero-filled, local dates
  counts:   { all, completed, pending, refunded, rejected, closed },
  cash_to_collect: { amount: int, count: int, items: PaymentRow[≤2] } }  // appointment order, in the period
```
**`GET /payments/export`** (shared filters + `sort`, `direction`) → `{ success, data: { filename:
"solo-booking-payments-<Y-m-d>.csv", csv } }`, same query as the list via `chunk( 500 )`, `Csv::build`
(formula-safe). Columns: Reference, Transaction ID, Client, Email, Service, Payment date (business-local
`Y-m-d`), Method, Type (Deposit/Full payment), Status (Paid/Pending/Refunded/Failed/Closed), Currency,
Amount, Refunded, Received. Money as `Money::toDecimal`.

`PaymentController` stays thin: `PaymentFiltersRequest->validate()` → `PaymentReport` → `Response`.
`PaymentReport` (service) owns `period()`, `query()` (the one filtered builder shared by list and
export), `list()`, `summary()`, `export()`, `present()`. No change to `POST bookings/{id}/mark_paid`.

*Rejected:* returning the summary inside the list (chart/methods would refetch on every page/search);
`GET /payments/{id}` (rows already carry everything the dialog shows); a `received_cents` computed
in JS from the page (must cover the whole period).

### D6. Time and money display

The server returns UTC and business-local strings; the UI never converts zones. Dates use `Intl`
(`formatDate`, `formatRange`) with the site locale; money uses `formatMoney` (configured currency,
integer cents). "Today / Yesterday / Tomorrow" compare local dates against the response `today`.
Header range: `Intl.DateTimeFormat#formatRange` (`Nov 17 – Dec 16, 2026`).

## Dependency contract (C6) and shared pieces

Assumed from C6 (`ui/src/shared/booking-editor/`, per its proposal): `BookingDialog({ bookingId,
onClose })` (fetches `GET bookings/{id}`; shows details, edit, cancel/delete) and the cash action
hook `useMarkBookingPaid()` that POSTs `bookings/{id}/mark_paid`, invalidates `bookings, clients,
dashboard, payments, slots`, and toasts "Cash payment recorded". The confirmation step itself lives
in this change (`MarkPaidConfirm`) because V8 shows it inside the payment dialog. If C6's names or
props differ, task 0.2 adapts only the import sites. Also reused if present, else added once in
`ui/src/lib`/`components`: `downloadCsv` (`lib/downloadCsv.ts`, extracted from `bookings/api.ts`),
`ArtworkBanner` atom (coast artwork + warm gradient, `aria-hidden` image, children on top; used by
the received panel and the dialog header, and by C6's week panel).

New shared component justified here: `molecules/SortHeader` is **not** added — Clients (C7) and
Payments each keep a feature-local sort header because their grids differ per breakpoint.

## UI

### Component tree

```
features/payments/index.tsx                 page: state (usePaymentFilters), data hooks, selection
 └ PageLayout (C1)  title "Payments", tile PageMark "payments", summary (aria-live polite),
    preferenceRows [coastal, reduce_motion] ("Page layout"),
    actions: PeriodMenu (Menu + calendar/chevron icons) , Button primary "Export CSV"
   ├ PaymentsEmpty                          "No payments yet" EmptyState when !summary.has_any
   └ .columns
     ├ Panel "Payments list"
     │  ├ SectionHeading: FilterTabs (All/Paid/Pending+CountBadge/Refunded/Failed) + SearchField
     │  ├ ActiveFilters                     removable chips (method, bucket)
     │  ├ components/PaymentSortHeader       5 sort buttons (aria-label "Sort by Client, currently ascending")
     │  ├ components/PaymentRow × n          <li><button>: Avatar, name+service, date, method icon, StatusBadge, amount+"Deposit", chevron
     │  ├ NoResults / EmptyState variants, ErrorState (retry), skeleton rows (LoadingState)
     │  └ Pagination ("1–7 of 18 payments", "1 / 3", prev/next)
     └ .stack
        ├ Panel components/ReceivedPanel     ArtworkBanner (title, total, count) + ActivityChart + MethodList
        │   ├ components/ActivityChart       bar buttons (aria-pressed, Tooltip), axis, hint ("2-day totals")
        │   └ components/MethodList          Card / Cash rows (aria-pressed)
        └ Panel components/CashToCollect     SectionHeading (hourglass, total) + ≤2 rows + "View all N cash payments"
   ├ components/PeriodMenu + CustomRangeDialog (Dialog, two date FormFields, validation)
   └ components/PaymentDialog               Dialog: ArtworkBanner header, identity, dl, reference CopyField, actions
        └ components/MarkPaidConfirm        second step: "Record cash payment?" Back / Mark as paid
 shared: BookingDialog (C6) opened by "View booking"
lib/            filters.ts (state + reducer rules + params), period.ts (presets, custom-range validation),
                chart.ts (axis labels, hint text, bar heights), dates.ts (relativeDay, labels), state.ts (labels/tone/title)
api.ts          usePayments, usePaymentSummary, useExportPayments, types
```
Atoms/molecules used are only C1 inventory names plus `ArtworkBanner`. `PeriodMenu` is feature-local
(C3's dashboard period control has a different preset list); extract to `shared/` when a third
screen needs it.

### Behaviour (from `payments.js`)

- **Filter state** (`useReducer`, `lib/filters.ts`, pure → Jest): `{ period, tab, method, bucket,
  search, sort, direction, page }`. Rules: changing period → reset everything else (page 1, tab All,
  no method/bucket/search); tab click → clear bucket and method, page 1; search → page 1 (debounced
  300 ms); method row → reset all, set method (toggle off if already set), tab = Paid (All when
  cleared); bar → reset all, set bucket (toggle), tab = Paid; chip × → clear that filter, tab All,
  page 1; sort click → same key flips direction, new key starts `desc` for date/amount and `asc` for
  the others; "View all N cash payments" → reset, method cash, tab Pending; empty-period action
  "Show all dates" → period `all`.
- **Params**: list/export = `{ period | from+to (or bucket start/end replacing the range), status,
  method, search, sort, direction, page, per_page: 7 }`. Summary = period params only.
- **Default sort** date, newest first. `per_page` 7 (V8's page, D7).
- **Selected payment** is the row object that was clicked (list or cash item); the dialog is not
  refetched. Closing returns focus to the opener; if the opener is gone (row left the filter after
  Mark as paid) focus moves to the list panel heading (`tabIndex -1`).
- **Mark as paid**: dialog step 2 (copy from `confirmCash`, minus the preview-only line): title
  "Record cash payment?", `<b>{client}</b> · {appointment date}, {time}`, "Record {amount} received
  in cash{ and confirm this booking}?" (suffix only when `booking.status === 'pending'`), buttons
  Back / Mark as paid. Success → close dialog, toast "Cash payment recorded", invalidations below.
  Failure → `Notice` (danger, `role=alert`) with the server message inside the dialog, form kept,
  and the payments queries refetched (stale `can_mark_paid`).
- **View booking**: closes the payment dialog, opens C6's `BookingDialog` for `booking.id`; hidden
  when `booking` is null. When it closes, focus returns to the originating row.
- **Copy reference**: clipboard write → label "Copied ✓" for 1.6 s (live region); failure →
  button swaps for a read-only selected input (V8).
- **Export**: disabled while the list `total` is 0 or while pending; mutation `GET payments/export`
  with the current filters → `downloadCsv`; toast "Exported N payments" (N = list total); failure
  toast (destructive) "Couldn't export payments. Try again."
- **≤1000px**: activating a method row, bar or cash item scrolls the list panel into view
  (`scrollIntoView({ block: 'start' })`, `behavior: auto` under reduced motion).
- **Pending counter** = `summary.counts.pending` (live pending payments in the period); hidden at 0.

### Data flow and invalidation

```
usePayments(params)      key ['payments','list', params]      keepPreviousData; gcTime default
usePaymentSummary(period) key ['payments','summary', period]  keepPreviousData
useExportPayments()      mutation, no cache
useMarkBookingPaid() (C6) onSuccess → invalidate ['bookings'], ['clients'], ['dashboard'], ['payments'], ['slots']
```
`queryKeys.payments` (`['payments']`) prefixes both payment keys, so every existing invalidation of
payments (booking create/update/cancel/delete/mark-paid) refreshes list and summary. Page changes
refetch only the list. Loading is per panel: list skeleton rows, received panel skeleton
(heading/chart/methods), cash panel skeleton; an error in one request shows `ErrorState` with retry
in that panel only.

### Responsive (V8 `payments.css` / `style.css`, viewport media queries, C1 D5 names)

| Viewport | Behaviour |
|---|---|
| >1350 | `.columns` = `minmax(0,1fr) clamp(348px,30%,400px)`; list grid `minmax(0,1fr) 12% 13% 14% 11% 14px`, gap `clamp(10px,1vw,18px)`; rows 7/page |
| ≤1350 / ≤1200 | C1 density tokens; columns `1fr 310px`; panels 16px inline padding |
| ≤1250 | right column 324px; list grid `1fr 69px 70px 86px 65px 13px`, gap 9px; badge padding 7px |
| 1001–1140 and ≤700 | Method column + header hidden: `1fr 69px 86px 65px 13px`, gap 8px |
| 1001–1100 | search input 158px, 11.5px |
| ≤1000 | single column (list first, then received + cash stacked; 761–1000 the two side panels sit in two columns); header wraps, actions left |
| ≤782 | WP mobile admin: workspace 28px margins; controls ≥40px (admin-responsive rule) |
| ≤760 | tab/search row wraps, tabs row 47px, search full width |
| ≤530 | grid `1fr 80px 59px` (Client / Status / Amount; date, chevron hidden), badge 11px, tabs spread full width, header buttons compact 12px, dialog actions flex |
| ≤375 | tabs 11px, count badge 15px, row avatar and period calendar icon hidden |
| height ≤840 | density tokens: label row 43px, received banner 119px, method rows 37px, chart min 72px |

Layout uses Tailwind arbitrary variants (`max-[1251px]:`) for the page-local breakpoints (C1 D5);
no inline styles except `--height`/`--delay` custom properties on bars.

### Motion (C1 tokens; all off under `prefers-reduced-motion` / `data-sb-motion=reduce`)

Bars grow from the baseline (`sb-grow-bar`, 420 ms `cubic-bezier(.22,.65,.3,1)`, stagger
`index × 18 ms`, backwards fill) on first data and on period change; bar hover/focus/pressed →
coral fill + `scaleY(1.035)` 150 ms; chevrons nudge `translateX(2px)` 180 ms on row hover;
dialog and menu enter (`sb-enter`, 160 ms); copied check draws (`sb-ink-check`); tab underline
slide. Reduced motion: bars render at final height, no transforms, dialogs appear instantly;
Tooltip still shows.

### Accessibility

- Header summary `aria-live="polite"`; pager text `role="status"`; toasts per C1.
- Tabs: `FilterTabs` (`aria-pressed`). Chart group "Filter by payment date"; each bar is a button with
  `aria-label="{range}, {amount} received"` + `aria-pressed`; hover/focus Tooltip `{range} · {amount}`,
  Esc dismisses. Methods group "Filter received payments by method"; rows
  `aria-label="Filter paid card payments, $690"` + `aria-pressed`.
- List is `<ul aria-label="Payments">` of `<li><button>`; sort buttons in a `role=group` "Sort payments"
  with `aria-label`/`aria-sort`-style text of the current order; chips are buttons "Clear Card filter".
- Period `Menu`: trigger `aria-expanded`/`aria-haspopup`; arrows move, Enter selects, Esc closes and
  returns focus to the trigger; the current preset is `checked`. Custom dialog: first field focused,
  Enter submits, errors in `FormField` (`aria-invalid`, described-by), Esc cancels, focus returns to the
  trigger.
- Dialogs: Radix focus trap + return; payment dialog title "Payment details", description = state line;
  step 2 focuses its title; Back returns focus to
  "Mark as paid" in step 1.
- Colour is never the only status signal (badge text + dot). Touch targets ≥40px ≤782.

### i18n

All strings `__()`/`_n()` with text domain `solo-booking`; counts use `_n` ("%d payment"/"%d
payments", "%d-day totals" with "Daily totals" for 1). Dates/ranges via `Intl` with the site locale;
money via `formatMoney`; state labels `Paid, Pending, Refunded, Failed, Closed`; method labels
`Card`, `Cash`, "Card via Stripe". PHP strings (CSV header, status labels) translated with `__()` and
added to the POT. Logical CSS properties only (RTL, D8); chevrons mirror under `[dir=rtl]`.

## Risks / Trade-offs

- [Backfill on large tables] → single `UPDATE`s by indexed status, run once (guards make re-runs
  no-ops); table sizes for a solo business are small.
- [`matching()` id list grows with a very short term] → capped by table size; acceptable, revisit with
  an `or_where_has` builder feature if a site hits limits.
- [Sorting by `client`/`date` uses correlated sub-select aliases] → fine at this scale; count query
  drops them.
- [`can_mark_paid` duplicates `markPaid`'s guards] → parity integration test enumerates
  status × method × booking-status and compares with the endpoint's outcome.
- [C6/C3 landing differently] → tasks 0.2/0.3 reconcile before UI work starts.

## Migration Plan

Deploy order is atomic (one release): migration adds/backfills columns on first request after
update (`sb_db_version` mismatch), writers use columns immediately. Rollback: `down()` restores JSON
keys then drops columns; the previous release reads JSON as before.

## Known deviations from V8

- Search matches client name/email/phone, service, transaction ID and cash reference; it does not
  match the words "Card"/"Cash".
- Status sort follows the stored status order (pending, completed, rejected, refunded), method sort
  the stored value (cash, stripe) — not the alphabetical order of the translated labels.
- Custom dates are limited to 366 days (server rule); "All time" has no limit.
- "View all N cash payments" filters Pending + Cash for the period, which may include past
  appointments the panel's N excludes (they belong to dashboard "Needs attention").
- Reference for cash payments is `P-<payment id>` (V8's `SB-41xx` is sample data); card = Stripe
  payment-intent id.
- Dialog actions/targets ≥40px at ≤782px (admin-responsive rule) where V8 is 35–38px.
- Concept `#detail-tip` hover tips are focusable `Tooltip`s.
- Top bar variant (`payments-topbar.png`) not built (D5); the preference row is omitted.
- Confirmation step omits V8's "Preview only. No money moves…" line (concept-only).
- Method rows have no separate `aria-label` (visible "Card $690" is the name, inside the group "Filter
  received payments by method") and the reference copy button is named "Copy <reference>": the
  design's labels failed axe `label-content-name-mismatch` (WCAG 2.5.3).
- Row service names ellipsize at ≤1024 and 390px where V8 lets them run into the next column.
- At 820px the WP admin menu auto-folds in the plugin (WordPress core rule) while the concept keeps it
  expanded; the composite offsets the whole page by the menu width (harness, not this screen).
- Reconciliation: the dashboard delta spec follows the archived C3 wording (`days[].received`,
  `totals.received`) and keeps its "Refund after the period" scenario.
