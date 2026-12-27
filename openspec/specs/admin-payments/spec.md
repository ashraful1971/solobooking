# admin-payments Specification

## Purpose

TBD - created by archiving change v8-payments. Update Purpose after archive.

## Requirements

### Requirement: Payments list API filters before paginating
`GET /payments` SHALL apply `period` or `from`/`to`, `status`, `method`, `search`, `sort`/`direction` and `page`/`per_page` (1–100, default 10) before pagination, return `total` for the whole match, and carry on each row its booking with what is still owed for it, client, service, `state`, `reference`, `purpose`, `currency`, `can_mark_paid`, `received_amount` and UTC plus business-local effective date. Invalid filters respond 422; non-admins are refused.

#### Scenario: Filters apply to the whole dataset
- **WHEN** 25 payments exist, 9 are completed cash in the period, and `status=completed&method=cash&per_page=5&page=2` is requested
- **THEN** `total` is 9, `results` has 4 rows, all completed cash, and `has_more` is false

#### Scenario: Time basis
- **WHEN** a payment created 3 days ago was completed today, and a pending payment was created 3 days ago, and `period=today` is requested
- **THEN** only the completed payment is returned; with `period=last_7_days` both are, ordered by effective date newest first

#### Scenario: Business-local days
- **WHEN** the business zone is `America/New_York` and a payment was received at 02:00 UTC on 2026-12-20
- **THEN** it is returned for `from=to=2026-12-19` and not for `from=to=2026-12-20`, and `occurred_local` is `2026-12-19 21:00:00`

#### Scenario: Search
- **WHEN** `search` is a client's name fragment, an email, a service name, a Stripe transaction id or `P-<id>`
- **THEN** only payments linked to that client/service, or with that id/transaction, are returned and `total` counts only them

#### Scenario: Sorting is whitelisted
- **WHEN** `sort=client&direction=asc` is requested, then `sort=drop%20table`
- **THEN** the first orders by client name with a stable `id` tie-break and the second falls back to date descending

#### Scenario: State mapping
- **WHEN** a pending payment's booking is cancelled or expired
- **THEN** its `state` is `closed`, `status=pending` excludes it, `status=closed` and `status=all` include it, and `can_mark_paid` is false

#### Scenario: Validation and auth
- **WHEN** `status=foo`, `method=paypal`, `period=decade`, only `from`, `to` before `from`, or a 400-day range is sent
- **THEN** the response is 422 with a message; an unauthenticated request is refused and no payment data is returned

#### Scenario: Payment without booking
- **WHEN** a payment without a booking is written
- **THEN** the database refuses it, so every row in the list has its booking

#### Scenario: Two payments of one booking
- **WHEN** a booking has a completed deposit and a completed balance payment
- **THEN** both are listed as their own rows with the same booking, with the purposes `deposit` and `balance`

### Requirement: Payments summary covers the whole period
`GET /payments/summary` SHALL return, for the selected period only: the net received total and count, method totals, a zero-filled chart of at most 16 consecutive business-local-day buckets, counts per `state`, `has_any`, and cash to collect (amount, count, first two items). Received money, method totals, the chart and cash to collect SHALL include only payments in the current business currency; counts include all.

#### Scenario: Net totals
- **WHEN** completed payments of 5000 (500 refunded) and 3000 exist plus a fully refunded 4000, a failed 2000 and a pending 1000 in the period
- **THEN** `received` is `{ amount: 7500, count: 2 }` and the methods sum to 7500

#### Scenario: Chart buckets
- **WHEN** the period is 30 days
- **THEN** `chart.step` is 2, there are 15 buckets covering the 30 days without gaps, the amounts sum to `received.amount`, and an empty bucket is 0
- **AND** for a 5-day period `step` is 1 with 5 buckets

#### Scenario: Chart days are business-local
- **WHEN** a payment is received at 02:00 UTC and the business zone is `America/New_York`
- **THEN** it falls in the previous local day's bucket

#### Scenario: Counts ignore the list filters
- **WHEN** the summary is requested with `status=completed&search=ana`
- **THEN** the filters are ignored and `counts` reflects every payment in the period (`pending` excludes closed ones)

#### Scenario: Cash to collect
- **WHEN** pending cash exists for an upcoming approved booking, for a booking that already ended, for a cancelled booking, and a pending card payment exists
- **THEN** only the first counts in `cash_to_collect`; items are ordered by appointment start and limited to two

#### Scenario: Dashboard parity
- **WHEN** the same data is summarised for `period=last_7_days`
- **THEN** `received.amount` equals the dashboard's `total_revenue`

#### Scenario: Nothing recorded
- **WHEN** no payment exists
- **THEN** `has_any` is false, totals are 0, `chart.buckets` are zero-filled and `cash_to_collect.items` is empty

#### Scenario: Payments in another currency
- **WHEN** a completed 5000 payment in USD and a completed 3000 payment in EUR exist in the period and the business currency is EUR
- **THEN** `received` is `{ amount: 3000, count: 1 }`, `counts.completed` is 2, and the list shows both payments, each in its own currency

### Requirement: Payments export matches the list
`GET /payments/export` SHALL return `{ filename, csv }` for every payment matching the same filters
and sort as the list (not just a page), as a UTF-8 CSV whose cells that start with a formula character
are neutralised, with a business-local payment date and decimal money.

#### Scenario: Parity with the list
- **WHEN** a filter matches 12 payments with `per_page=5`
- **THEN** the export has a header plus 12 rows in the list's order

#### Scenario: Spreadsheet-safe
- **WHEN** a client name starts with `=`
- **THEN** the exported cell starts with an apostrophe

#### Scenario: Auth
- **WHEN** the export is requested without admin rights
- **THEN** it is refused and no CSV is returned

### Requirement: Payments screen header and period
The Payments screen SHALL show the title, the period range and total payment count
("Nov 17 – Dec 16, 2026 · 18 payments", announced politely), a layout-preferences control, a period
menu (Last 7 days, Last 30 days — default and including today, This month, Last month, All time,
Custom dates with a dialog), and Export CSV. Changing the period SHALL reset the tab, method,
bucket, search and page.

#### Scenario: Default
- **WHEN** the owner opens Payments
- **THEN** the period button reads "Last 30 days", the header range ends today and the count equals the summary's `counts.all`

#### Scenario: Custom dates
- **WHEN** the owner picks Custom dates, enters an end before the start
- **THEN** the dialog shows "Choose an end date on or after the start date." and does not apply; a range over 366 days shows "Choose a range of up to 366 days."; a valid range applies, closes the dialog, returns focus to the period button and updates header, list and panels

#### Scenario: Keyboard
- **WHEN** the owner opens the period menu with Enter, moves with the arrow keys and presses Escape
- **THEN** the menu closes and focus returns to the period button; Enter on an item selects it

#### Scenario: Export disabled
- **WHEN** the current list has no rows
- **THEN** Export CSV is disabled; otherwise activating it downloads the CSV for the current filters and a toast says "Exported N payments"

#### Scenario: Export failure
- **WHEN** the export request fails
- **THEN** a destructive toast says the export failed and the screen is unchanged

### Requirement: Payment list tabs, search, sorting and paging
The list SHALL offer All / Paid / Pending (live pending count, hidden at 0) / Refunded / Failed tabs, search, sortable Client, Date, Method, Status and Amount headers, seven rows per page and a pager ("1–7 of 18 payments", "1 / 3"). A row shows avatar, client, service, relative date, method, status, amount and a "Deposit" label when the amount is below the service price.

#### Scenario: Tabs
- **WHEN** the owner selects Pending
- **THEN** only live pending payments are listed, page 1, the tab is pressed, and any method/bucket chip is cleared

#### Scenario: Search
- **WHEN** the owner types a client name
- **THEN** after a short pause the list shows only that client's payments from page 1 and the pager total updates

#### Scenario: Sort
- **WHEN** the owner activates Amount twice
- **THEN** rows are first highest-first then lowest-first, and the header's accessible name says "currently descending" then "ascending"

#### Scenario: Pager
- **WHEN** 18 payments match
- **THEN** page 1 shows 7 rows and "1–7 of 18 payments"; Next goes to "8–14 of 18 payments" and Previous is disabled on page 1; with 7 or fewer the pager shows only the count

#### Scenario: Date and deposit labels
- **WHEN** a payment of 3000 for a 12000 service was received today
- **THEN** the row reads "Today", the amount shows the formatted 30.00 with "Deposit" beneath, and a full payment shows no label

### Requirement: Activity chart and method totals filter the list
The "Payments received" panel SHALL show the net total and count for the whole period, an Activity
bar chart (hint "Daily totals" or "N-day totals", date axis) and Card / Cash totals. Activating a bar
or a method row SHALL filter the list to the paid payments behind it, show a removable chip and mark
the control pressed; activating it again clears the filter.

#### Scenario: Bar filter
- **WHEN** the owner activates a 2-day bar
- **THEN** the tab becomes Paid, a chip with that date range appears, the list shows only completed payments dated in that range, and the bar is pressed

#### Scenario: Method filter
- **WHEN** the owner activates "Cash $570"
- **THEN** the list shows paid cash payments of the period, a "Cash" chip appears; removing the chip restores All

#### Scenario: Whole-period totals
- **WHEN** a bar, method or tab filter is active
- **THEN** the received total, count, chart and method totals do not change

#### Scenario: Bar tooltip and label
- **WHEN** a bar receives hover or keyboard focus
- **THEN** a tooltip shows "{range} · {amount}" and Escape hides it; the bar's accessible name is "{range}, {amount} received"

#### Scenario: Small screens
- **WHEN** a bar or method is activated at 390px
- **THEN** the list panel scrolls into view

### Requirement: Cash to collect
The "Cash to collect" panel SHALL show the total of pending cash on live upcoming bookings in the
period, up to two rows (client, "Today/Tomorrow/short date · time", amount) that open the payment
dialog, and "View all N cash payments" when there are more than two, which filters the list to
pending cash. With none it SHALL say "No cash to collect for this period".

#### Scenario: Rows and view all
- **WHEN** three eligible cash payments exist
- **THEN** two rows and "View all 3 cash payments" are shown; activating the link sets tab Pending and method Cash and shows the list

#### Scenario: Nothing to collect
- **WHEN** no payment is eligible
- **THEN** the panel shows a check icon with "No cash to collect for this period" and a zero total

### Requirement: Payment details and Mark as paid
Activating a payment SHALL open a "Payment details" dialog with state banner, amount, date, client, status, service, appointment, price, type, method, balance, refunded amount, a copyable reference, View booking and — only when `can_mark_paid` — Mark as paid, which asks for confirmation and then calls `POST bookings/{id}/mark_paid`. There SHALL be no charge or refund control.

#### Scenario: Paid deposit
- **WHEN** a completed 3000 card payment for a 12000 service is opened
- **THEN** the dialog shows "Payment received", Payment type "Deposit", Method "Card via Stripe", Remaining balance 90.00 and the Stripe transaction id

#### Scenario: Pending cash
- **WHEN** a pending cash payment on an upcoming booking is opened
- **THEN** "Awaiting payment", reference label "Payment reference" and a Mark as paid button are shown

#### Scenario: Confirm and record
- **WHEN** the owner presses Mark as paid and then confirms
- **THEN** the booking mark-paid request is sent once, the dialog closes, a toast says "Cash payment recorded", and the list row, tab counts, cash panel, received total and chart refresh; the dashboard, bookings and clients queries are invalidated

#### Scenario: Back from confirmation
- **WHEN** the owner presses Back on the confirmation
- **THEN** the details step shows again with focus on Mark as paid and nothing is sent

#### Scenario: Not eligible
- **WHEN** a card payment, a completed payment, or pending cash on a cancelled booking is opened
- **THEN** no Mark as paid button is shown

#### Scenario: Server refuses
- **WHEN** the mark-paid request answers 422 (already paid elsewhere)
- **THEN** the dialog stays open on the confirmation with the server message in an alert, and the payments queries refetch so the button disappears

#### Scenario: Copy reference
- **WHEN** the owner activates the reference button
- **THEN** the reference is copied and the button reads "Copied" for about 1.6 s; if the clipboard is unavailable a read-only selected field replaces it

#### Scenario: View booking
- **WHEN** the owner activates View booking
- **THEN** the payment dialog closes and the shared booking dialog for that booking opens; with no linked booking the action is absent

#### Scenario: Keyboard and focus
- **WHEN** the dialog opens from a row and is closed with Escape
- **THEN** focus returns to that row; if the row left the filtered list, focus moves to the list panel

#### Scenario: Phone
- **WHEN** the dialog opens at 390px
- **THEN** it fits the viewport width, its action buttons share the row equally and no horizontal scroll appears

### Requirement: Payments screen states
The screen SHALL show loading skeletons per panel, a per-panel error state with a retry that reloads
only that request, "No payments yet" (with Payment settings and View bookings actions) when no
payment exists, "No payments in this period" (with "Show all dates") for an empty period, and
"No matching payments" (with "Clear filters") when filters match nothing; empty states hide the
column labels and pager.

#### Scenario: Never any payment
- **WHEN** `has_any` is false
- **THEN** the screen shows "No payments yet" with "Payment settings" and "View bookings"

#### Scenario: Empty period
- **WHEN** the period has no payments but others exist
- **THEN** "No payments in this period / Choose a different date range." is shown with "Show all dates", which switches the period to All time

#### Scenario: No match
- **WHEN** a search matches nothing
- **THEN** "No matching payments / Try a different search or clear the filters." is shown and "Clear filters" resets tab, method, bucket and search

#### Scenario: Load error
- **WHEN** the list request fails
- **THEN** the list panel shows the error message and "Try again", the received and cash panels stay usable, and retry refetches the list

#### Scenario: Loading
- **WHEN** data is loading
- **THEN** skeleton rows and panel skeletons render and the container is announced as busy; no layout jump when data arrives

### Requirement: Payments layout is responsive and honours reduced motion
The screen SHALL follow V8's breakpoints (design.md table) with no horizontal page scroll from 390px,
and chart bars and hover/enter animations SHALL be disabled under `prefers-reduced-motion` or the
Reduce motion preference.

#### Scenario: Two columns
- **WHEN** the viewport is 1366×768
- **THEN** the list panel and the received/cash column sit side by side and the list has a Method column

#### Scenario: Method column hidden
- **WHEN** the viewport is 1100px or 700px wide
- **THEN** the Method header and cells are hidden and the other columns remain visible

#### Scenario: Single column
- **WHEN** the viewport is 820px
- **THEN** the list is above the received and cash panels, which sit side by side

#### Scenario: Phone
- **WHEN** the viewport is 390px
- **THEN** rows show client, status and amount only, tabs span the width, search is full width, and the document has no horizontal scroll

#### Scenario: Reduced motion
- **WHEN** reduced motion is requested
- **THEN** bars have their final height immediately and no animation runs on the chart, rows or dialog

### Requirement: Payment type names the purpose
The payments list, the payment dialog and the export SHALL name a payment Deposit, Full payment or Balance from its stored purpose, and the export SHALL give each row its own currency.

#### Scenario: Export of two currencies
- **WHEN** a USD deposit and a EUR balance payment are exported
- **THEN** their rows read Deposit with USD and Balance with EUR
