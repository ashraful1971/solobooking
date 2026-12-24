# admin-bookings Specification

## Purpose
Defines the admin Bookings list's search, filter, and pagination contract, so that what an
owner sees and searches reflects their entire booking history, not just whichever page happens
to be loaded.

## Requirements

### Requirement: Search operates across the full dataset
Searching the admin Bookings list by client name or service SHALL return matching bookings
regardless of which page they would otherwise appear on.

#### Scenario: Searching for a booking on a different page
- **WHEN** an admin has more bookings than fit on one page, and searches for the name of a
  client whose booking is on a page other than the one currently displayed
- **THEN** that booking appears in the search results

### Requirement: Status filter operates across the full dataset
Filtering the admin Bookings list by view, status, service, date or search SHALL return all matching
bookings across every page, not only those on the currently loaded page, with filters and ordering
applied on the server before pagination.

#### Scenario: Filtering by status with results on multiple pages
- **WHEN** an admin has bookings with a given status spread across more than one page and chooses that status in the filter box
- **THEN** the list shows bookings from across the full dataset for that status, paginated as needed, not just the ones from the previously-loaded page

### Requirement: Status tab counts reflect the full dataset
The Pending tab's counter and the header summary SHALL reflect the whole dataset, not the loaded
page or the current filters.

#### Scenario: Count accuracy with multiple pages
- **WHEN** an admin has 8 pending bookings, 6 per page, and a search that matches none of them
- **THEN** the Pending tab shows 8

### Requirement: Pagination controls remain usable at scale
The Bookings list's pagination control SHALL stay compact regardless of how many pages exist: a
summary, the current page out of the last, and previous/next buttons disabled at the ends.

#### Scenario: Large number of pages
- **WHEN** the Bookings list has 300 matching bookings
- **THEN** the footer shows "1–6 of 300 bookings", "1 / 50", previous disabled and next enabled, and no per-page buttons

### Requirement: Consistent loading, error and empty states
Every admin screen that loads server data SHALL show a skeleton while loading, a plain-language
error with a retry action if the request fails, and a helpful empty state when there is nothing to
show. On Bookings the error SHALL read "We couldn't load bookings" / "Check your connection and try
again. Your saved data is unchanged." with Try again; a successful retry SHALL move focus to the page
heading.

#### Scenario: Request fails
- **WHEN** the bookings request fails
- **THEN** the list area shows "We couldn't load bookings" with a "Try again" button that re-runs the request

#### Scenario: No matching bookings
- **WHEN** a filter or search matches no bookings
- **THEN** the list shows "No matching bookings" with Clear filters

#### Scenario: Loading
- **WHEN** the first bookings request is in flight
- **THEN** a "Loading bookings…" status and row skeletons are shown and the region is `aria-busy`

### Requirement: Changes refresh dependent data
After a booking is created, edited, cancelled, deleted or marked paid, the bookings list, summary,
week schedule, booking detail, dashboard, clients, payments and cached slot availability SHALL
refresh without a page reload. The agenda SHALL also refetch when the next listed session of today
ends and when the tab becomes visible, without moving focus.

#### Scenario: Cancelling a booking
- **WHEN** an owner cancels a booking from the dialog
- **THEN** the dialog closes and the list, Pending counter, summary and week panel reflect the new status

#### Scenario: Session ends while open
- **WHEN** the only remaining session today ends while Upcoming is shown
- **THEN** the list refetches and that session leaves Upcoming

### Requirement: Locale-aware formatting
Dates, times and money in the admin SHALL be formatted with the site locale and the configured
currency rather than fixed English patterns, and counts SHALL use translated plural forms.

#### Scenario: Non-English site locale
- **WHEN** the site language is German
- **THEN** booking dates, times, the week range and amounts use German formatting and "booking"/"bookings" use the German plural forms

### Requirement: Admins can create bookings for any offered slot
`POST /bookings` SHALL accept `booking_type_id`, `name`, `email`, `phone`, optional `message`,
`date`, `start_time` (`H:i`), `payment_status` (`unpaid` or `paid`) and `notify_customer`, and
SHALL apply the same slot validation as the public form, including buffers and conflicts. The new
booking SHALL be approved. Paid SHALL record a completed cash payment and set `paid_amount`;
unpaid SHALL record a pending payment when a deposit is due. The customer SHALL be emailed only when
`notify_customer` is set.

#### Scenario: Slot not offered
- **WHEN** the admin picks a time the business does not offer
- **THEN** the response is 422 and nothing is created

### Requirement: Admins can mark a pending payment as paid
`POST /bookings/{id}/mark_paid` SHALL complete a pending non-card payment, set the booking's
`paid_amount` to the payment amount and fire `solo_booking/booking_paid`; it SHALL respond 422 when
there is no pending payment, the payment is a card payment, or the booking is finished.

#### Scenario: Second attempt
- **WHEN** a booking already marked paid is marked again
- **THEN** the response is 422 and no second event fires

### Requirement: Bookings carry their payment
Booking responses SHALL include `payment` as `{id, method, status, amount}` or null, and
`booking_type` as specified in "Bookings embed their service".

#### Scenario: List and detail
- **WHEN** bookings are listed or fetched
- **THEN** each includes its payment and service without extra requests

### Requirement: Admin slot lookup is not rate limited
`GET /admin/slots?booking_type_id=&month=YYYY-MM[&exclude_booking_id=]` SHALL return a month of
slots in the public shape, for admins only, treating the excluded booking as free. Users with
`manage_options` SHALL bypass public rate limits.

#### Scenario: Busy admin
- **WHEN** an admin loads many months in a minute
- **THEN** no request is answered 429

#### Scenario: Excluding the edited booking
- **WHEN** a booking holds 10:00–11:00 and slots are requested with its id excluded
- **THEN** 10:00 is offered

### Requirement: Owners can add a booking
A New booking dialog (shared by every screen) SHALL collect an active service, date, a time from
`admin/slots`, client name, email, phone, optional notes, the deposit's paid state (only when a
deposit is due) and "Email the client", validating inline before posting `bookings`. Add booking
SHALL stay disabled until a time is chosen.

#### Scenario: No active service
- **WHEN** every service is hidden and the owner opens New booking
- **THEN** the dialog reads "Make a service active before adding a booking." with Go to Services

#### Scenario: Inline validation
- **WHEN** the owner submits with a blank phone and an invalid email
- **THEN** both fields show their errors and no request is sent

#### Scenario: Slot conflict
- **WHEN** the server rejects the chosen time with `code` `slot_unavailable`
- **THEN** the dialog stays open with every field kept, the times refresh without that time, an alert reads "{time} is no longer available. Choose another time. Your details are still here." and focus moves to the first time

#### Scenario: Next available day
- **WHEN** the chosen date has no open times and the owner presses Next available day
- **THEN** the date changes to the date returned by `admin/slots/next` and its times are shown, or "No available days left in the booking window." when there is none

#### Scenario: Phone dialog
- **WHEN** the owner opens New booking at 390px
- **THEN** the dialog fits the viewport width with three time columns and no horizontal scroll

### Requirement: Payment status and Mark as paid
The booking dialog SHALL label the payment "Paid", "Deposit paid", "Unpaid", "Deposit unpaid", "Not
collected" (pending on a booking that no longer holds its slot), "Refunded", "Failed", "No deposit
required" (no payment, priced service) or "Free", with method and amount, and SHALL offer Mark as
paid only for a pending cash payment on a booking holding its slot, after the confirmation "Record
cash payment?".

#### Scenario: Mark as paid
- **WHEN** the owner confirms Mark as paid on an unpaid cash booking
- **THEN** `POST bookings/{id}/mark_paid` is called, the dialog closes, the toast reads "Cash payment recorded" and reopening the booking shows "Paid" without Mark as paid

### Requirement: Admin does not use public endpoints
Admin screens SHALL read services from `booking_types` and slots from `admin/slots`.

#### Scenario: Slot request
- **WHEN** the New Booking drawer loads a month
- **THEN** it calls `admin/slots?booking_type_id=&month=YYYY-MM`

### Requirement: Paid amount reflects received payments
Changing a booking's service SHALL NOT change `paid_amount`.

#### Scenario: Service change on unpaid booking
- **WHEN** the service of an unpaid booking changes
- **THEN** `paid_amount` stays 0

### Requirement: Approved bookings are labelled Confirmed
Every user-facing label for status `approved` SHALL read "Confirmed", including emails.

#### Scenario: Status badge
- **WHEN** a booking is approved
- **THEN** its badge, drawer and emails read "Confirmed"

### Requirement: Search matches customer contact details
Booking search SHALL match customer name, email, phone and service name.

#### Scenario: Email search
- **WHEN** the owner searches a customer's email
- **THEN** that customer's bookings are listed

### Requirement: Bookings with a recorded payment are not deletable
Deleting a booking for which money was received, refunded or not, SHALL fail with 422 and the message "This booking has
a recorded payment. Cancel it instead to keep your payment records accurate." Card payments made
in Stripe's test mode do not count as money. Other deletions SHALL remove the booking and all its
payments in one transaction. Booking responses SHALL carry `can_delete`, and the UI SHALL not offer
Delete when it is false.

#### Scenario: Paid booking
- **WHEN** the owner opens a booking with a completed payment
- **THEN** no Delete action is shown

#### Scenario: Refunded booking
- **WHEN** the owner deletes a booking whose only payment was received and then refunded in full
- **THEN** the response is 422 and the booking and its payment remain

#### Scenario: Paid with a test card
- **WHEN** the owner deletes a booking whose only payment was completed in Stripe's test mode
- **THEN** the booking and the payment are removed and no longer count in any total

### Requirement: Export bookings as CSV
The owner SHALL be able to download every booking that matches the current view, status, service,
date and search — across all pages, in the list's order — as a CSV file with a header row and one
row per booking, built from the same query as the list. A toast SHALL report "Exported {n}
booking(s)"; a failure SHALL show an error toast and keep the screen unchanged.

#### Scenario: Export filtered bookings
- **WHEN** the owner chooses service "Strategy session" on Upcoming, with 9 matches over two pages, and clicks Export CSV
- **THEN** a file named `solo-booking-bookings-YYYY-MM-DD.csv` downloads with exactly those 9 rows in start order and the toast reads "Exported 9 bookings"

#### Scenario: Only the owner can export
- **WHEN** a request to the export endpoint has no admin session
- **THEN** it is refused and no data is returned

### Requirement: Spreadsheet-safe CSV
Exported cells SHALL be quoted per RFC 4180, the file SHALL start with a UTF-8 BOM, and any cell beginning with `=`, `+`, `-`, `@`, tab or carriage return SHALL be prefixed with `'`.

#### Scenario: Formula in a customer name
- **WHEN** a booking's customer name is `=HYPERLINK("http://x")`
- **THEN** the exported cell is `'=HYPERLINK(""http://x"")` inside quotes and is not run as a formula

### Requirement: Booking views are computed on the server
`GET /bookings` SHALL accept `view` (default `all`), evaluated against now in UTC: `upcoming` =
approved or pending and ending after now; `pending` = status pending; `past` = ended at or before
now; `all` = every booking. The view's order (upcoming and pending by start ascending, past by start
descending, all = not-yet-ended first ascending then the rest descending, ties by id) SHALL apply
before pagination. An unknown view SHALL be answered 422.

#### Scenario: Upcoming excludes ended and cancelled sessions
- **WHEN** the owner has an approved booking that ended an hour ago, an approved booking starting tomorrow and a cancelled booking starting tomorrow, and requests `view=upcoming`
- **THEN** only the booking starting tomorrow is returned and `total` is 1

#### Scenario: Session in progress is upcoming
- **WHEN** an approved booking started 10 minutes ago and ends in 50 minutes
- **THEN** it is returned by `view=upcoming` and not by `view=past`

#### Scenario: All view ordering across pages
- **WHEN** there are 4 future and 4 past bookings and the owner requests `view=all&per_page=3&page=2`
- **THEN** the page holds the last future booking (latest start) followed by the two most recent past bookings, and `total` is 8

#### Scenario: Invalid view
- **WHEN** `view=later` is requested
- **THEN** the response is 422

### Requirement: Service and date filters apply before pagination
`GET /bookings` SHALL accept `booking_type_id` and `date` (`Y-m-d`, one business-local day mapped to
`[local midnight, next local midnight)` in UTC) and combine them with `view`, `status` and `search`
before pagination; `total` SHALL count the full match. An invalid date SHALL be answered 422.

#### Scenario: Date filter in a non-UTC zone
- **WHEN** the business time zone is America/New_York and a booking starts at 23:30 local on 2026-12-17 (04:30 UTC on 2026-12-18) and the owner requests `date=2026-12-17`
- **THEN** that booking is returned and a booking at 00:30 local on 2026-12-18 is not

#### Scenario: Service filter on page two
- **WHEN** 8 bookings use service A and 5 use service B and the owner requests `booking_type_id=A&per_page=6&page=2`
- **THEN** the page holds 2 service-A bookings and `total` is 8

#### Scenario: Status combined with search
- **WHEN** the owner requests `status=cancelled&search=ann`
- **THEN** only cancelled bookings whose client name, email, phone or service contains "ann" are returned

### Requirement: Page size is requested and capped
`GET /bookings` SHALL accept `per_page` (default 10); values above 100 SHALL be treated as 100 and
values below 1 SHALL be answered 422. The Bookings screen SHALL request 6 per page.

#### Scenario: Oversized page
- **WHEN** `per_page=500` is requested and 150 bookings exist
- **THEN** 100 results are returned with `limit` 100 and `total` 150

### Requirement: Agenda summary and business-local today
`GET /bookings` SHALL return `today` (business-local `Y-m-d`) and `summary` with `upcoming`
(holding a slot and ending after now), `today` (holding a slot and starting on the business-local
today), `pending` and `all`, each over the whole dataset regardless of filters.

#### Scenario: Summary ignores filters
- **WHEN** the owner has 10 upcoming bookings of which 4 are today and 1 is pending, and requests `search=zzz`
- **THEN** `results` is empty and `summary` is `{upcoming: 10, today: 4, pending: 1, all: N}` where N is every booking

### Requirement: Locate a booking's page
`GET /bookings` SHALL accept `locate` (booking id). For views `upcoming`, `pending` and `past`, when
the booking is in the filtered match, the response SHALL be the page that contains it
(`current_page` reports it); otherwise `page` is used.

#### Scenario: New booking lands on its page
- **WHEN** 9 upcoming bookings exist and the owner requests `view=upcoming&per_page=6&locate=<id of the 8th>`
- **THEN** `current_page` is 2 and the results contain that booking

### Requirement: Bookings embed their service
Every booking in list, detail, create, update and mark-paid responses SHALL include `booking_type`
as the service record (the same fields `GET booking_types/{id}` returns, including `id`, `name`,
`description`, `duration`, `price`, `buffer_time`, `deposit_type`, `deposit_amount`, `active` and
`tile_color`), or null when the service no longer exists. The admin UI SHALL NOT page through services to name bookings.

#### Scenario: Row names without extra requests
- **WHEN** the Bookings screen loads one page
- **THEN** no request to `booking_types` is made to label the rows

### Requirement: Week schedule endpoint
`GET /bookings/schedule?from=Y-m-d&to=Y-m-d` (admin only) SHALL return, for an inclusive span of at
most 42 business-local days, `days` (each date with its working windows: weekly hours, replaced by
custom hours, minus time off) and every approved or pending booking starting in the span with
`duration_minutes` (from its stored UTC start and end) and `buffer_minutes` (the service's own
buffer, else the global default buffer), independent of list filters and pagination.

#### Scenario: Full week regardless of list page
- **WHEN** a week holds 12 approved or pending bookings and 2 cancelled ones
- **THEN** the response lists exactly the 12, each with duration and buffer

#### Scenario: Closed and custom days
- **WHEN** Saturday has no weekly hours, Tuesday has custom hours 10:00–14:00 and Wednesday has time off 12:00–13:00 within 09:00–17:00
- **THEN** Saturday's windows are empty, Tuesday's are `[["10:00","14:00"]]` and Wednesday's are `[["09:00","12:00"],["13:00","17:00"]]`

#### Scenario: Span too long or reversed
- **WHEN** `from=2026-12-01&to=2027-02-01` or `to` is before `from`
- **THEN** the response is 422

#### Scenario: Not an admin
- **WHEN** the request has no admin session
- **THEN** it is refused and no bookings are returned

### Requirement: Slot conflicts are machine-readable
When creating or updating a booking fails because the time is taken, blocked or no longer offered,
the error response SHALL include `code: "slot_unavailable"` with the existing status (409, or 422
for "no longer available") and message.

#### Scenario: Taken while the form was open
- **WHEN** an admin posts a booking for a time another booking took a moment earlier
- **THEN** the response is 409 with `code` `slot_unavailable` and nothing is created

### Requirement: Next available day
`GET /admin/slots/next?booking_type_id=&after=Y-m-d[&exclude_booking_id=]` SHALL return the first
business-local date after `after` with at least one offered time within the booking window, or
`date: null` when none remains.

#### Scenario: Skips a full day
- **WHEN** Thursday is fully booked and Friday has open times, and `after` is Wednesday
- **THEN** `date` is Friday

#### Scenario: Window exhausted
- **WHEN** no offered time exists between `after` and today plus the advance limit
- **THEN** `date` is null

### Requirement: Service is locked after payment
Updating a booking whose payment is completed SHALL be refused with 422 when `booking_type_id`
changes; other edits SHALL succeed. The edit form SHALL disable the service with "Service locked
after payment".

#### Scenario: Paid booking service change
- **WHEN** an admin changes the service of a booking with a completed payment
- **THEN** the response is 422 and the booking's service, amount and paid amount are unchanged

### Requirement: Bookings agenda screen
The Bookings screen SHALL show the V8 header (today's date tile, "{n} upcoming · {m} today", Export
CSV, New booking), tabs Upcoming / Pending (count, hidden at 0) / Past / All, search, a filter
toggle, and the page's bookings under business-local day headings (Today, Tomorrow, Yesterday or
weekday, plus short date). Rows show time and minutes, avatar, client and service, status, price or
"Free" and a chevron, and open the booking dialog. A footer shows the range summary and page
controls.

#### Scenario: Day headings
- **WHEN** the page holds bookings on today, tomorrow and a date in the next year
- **THEN** the headings read "Today", "Tomorrow" and the weekday with a short date that includes the year

#### Scenario: Single page footer
- **WHEN** 4 bookings match
- **THEN** the footer reads "4 bookings" without page buttons

#### Scenario: Populated agenda
- **WHEN** the owner opens Bookings with the V8 fixture
- **THEN** the summary reads "10 upcoming · 4 today", Upcoming is selected, the first heading is "Today" with "Dec 16" style date, six rows are shown and the footer reads "1–6 of 10 bookings" and "1 / 2"

#### Scenario: Tab switch keeps search and service
- **WHEN** the owner has searched "lee", chosen a service and a date, then selects Past
- **THEN** the search and service remain, the date and status filters are cleared and page 1 of Past is shown

#### Scenario: Keyboard through the agenda
- **WHEN** the owner tabs from the tabs through search, filter toggle and the rows and presses Enter on a row
- **THEN** each control shows a visible focus ring and the booking dialog opens for that row

### Requirement: Filter box and applied chips
The filter toggle SHALL open an inline box with Service, Status and Date fields and Reset. Choosing a
status or a date SHALL switch to All; changing any filter SHALL return to page 1. While the box is
closed, each applied filter SHALL appear as a removable chip and the toggle SHALL show its filtered
state. Reset SHALL return to Upcoming with no search or filters.

#### Scenario: Chip removal
- **WHEN** the owner applies service "Strategy session", closes the box and activates the chip "Remove Strategy session filter"
- **THEN** the service filter is cleared, page 1 is shown and focus moves to the filter toggle

### Requirement: Agenda empty states
The screen SHALL pick one empty state by precedence: calendar clear (no bookings at all), a
date-only filter (open or closed day), Pending with nothing pending ("All caught up"), otherwise "No
matching bookings" with Clear filters. Export CSV SHALL be disabled when the match is empty.

#### Scenario: Calendar clear
- **WHEN** no booking exists at all
- **THEN** one panel reads "Your calendar is clear" with Booking page and New booking, and the header shows neither Export CSV nor New booking

#### Scenario: All caught up
- **WHEN** the owner selects Pending and nothing is pending
- **THEN** the agenda reads "All caught up" / "There are no pending bookings." with Back to upcoming

#### Scenario: No matches
- **WHEN** a search matches nothing
- **THEN** the agenda reads "No matching bookings" / "Try another name or clear the filters." with Clear filters and Export CSV is disabled

#### Scenario: Closed day
- **WHEN** the owner selects a Sunday with no working hours in the week panel
- **THEN** the agenda reads "Closed on Sun, Dec 20" with Back to upcoming and no New booking

#### Scenario: Empty open day
- **WHEN** the owner selects tomorrow, an open day with no bookings
- **THEN** the agenda reads "No bookings on …" with Back to upcoming and New booking, and New booking opens the form on that date

### Requirement: Week panel
A week panel, fed by `GET bookings/schedule` independently of list filters and page, SHALL show the
week title and totals, the date range (opens Jump to date), previous / Today / next, an hours axis,
seven day tracks (WordPress week start) with booked, pending and hatched buffer blocks, per-day
counts, today highlighted, closed days hatched, and a Booked / Pending / Buffer legend.

#### Scenario: Week header and axis
- **WHEN** this week has 12 approved or pending bookings totalling 585 minutes, hours 09:00–17:00 and one booking ending 18:15
- **THEN** the panel reads "This week" and "12 bookings · 9h 45m" and the axis labels read "9 AM", "2 PM" and "7 PM"

#### Scenario: Select a weekday
- **WHEN** the owner activates Thursday's track
- **THEN** the agenda switches to All filtered to that date, Thursday's track is pressed, and activating it again returns to Upcoming

#### Scenario: Navigate weeks
- **WHEN** the owner presses Next week
- **THEN** the panel shows next week titled "Next week" and the agenda is unchanged; Today then shows this week and filters the agenda to today

#### Scenario: Jump to date
- **WHEN** the owner opens Jump to date, enters a date two months ahead and presses Show bookings
- **THEN** the panel shows that date's week, the agenda is filtered to that date and focus returns to the range button

#### Scenario: Hover and focus tips
- **WHEN** the pointer rests on a booking block, then on its buffer block, then keyboard focus lands on a day track
- **THEN** the tooltip reads "9:30 AM – 10:30 AM · Jordan Ellis", then "15 min buffer after Jordan Ellis", then the day's label such as "Mon, Dec 14, 3 bookings"; Escape hides it, and the matching agenda row is highlighted while its block is hovered

#### Scenario: Schedule fails to load
- **WHEN** `bookings/schedule` fails while the list loads
- **THEN** the week panel shows an error with Try again and the agenda stays usable

### Requirement: Booking dialog
Opening a booking SHALL show a centred "Booking details" dialog with client, status, a ticket
(service, date, time range), price, payment, method, remaining balance and notes. Cancel booking and
Edit booking SHALL be offered while it holds its slot, Delete only when `can_delete` is true, Mark
as paid only for a pending cash payment while it holds its slot. Cancel, Delete and Mark as paid
confirm in the same dialog with Back. There is no Confirm booking action.

#### Scenario: Remaining balance
- **WHEN** the owner opens a booking whose $30 deposit on a $120 service is paid
- **THEN** Payment reads "$30 · Deposit paid" and Remaining balance reads "$90"

#### Scenario: Pending cash deposit
- **WHEN** the owner opens an approved booking with a pending $30 cash deposit on a $120 service
- **THEN** Payment reads "$30 · Deposit unpaid", Method "Cash", and Edit booking and Mark as paid are shown with Mark as paid primary

#### Scenario: Card checkout in flight
- **WHEN** the owner opens a pending booking with a pending card payment
- **THEN** Edit booking is the primary action and Mark as paid and Confirm booking are absent

#### Scenario: Cancel with confirmation
- **WHEN** the owner chooses Cancel booking, sees "Cancel booking?" and confirms
- **THEN** `PATCH bookings/{id}/cancel` is called, the dialog closes, the toast reads "Booking cancelled", and the list, counts and week panel refresh

#### Scenario: Back from a confirmation
- **WHEN** the owner chooses Delete then Back
- **THEN** the details view returns with focus on Delete

#### Scenario: Action fails
- **WHEN** Mark as paid is confirmed and the server answers 422
- **THEN** the dialog stays open on the confirmation, shows the server message as an alert and re-enables Mark as paid

#### Scenario: Escape returns focus
- **WHEN** the owner opens a booking from a row and presses Escape
- **THEN** the dialog closes and focus returns to that row

### Requirement: Edit and reschedule a booking
Edit booking SHALL switch the dialog to a prefilled form (active services plus the current one).
Times SHALL come from `admin/slots` excluding the edited booking, and its current start stays
selectable when date and service are unchanged. Save SHALL `PUT bookings/{id}`; Cancel returns to
details. After saving, the agenda SHALL show the booking's view and page, the week panel its week,
and focus its row.

#### Scenario: Saved booking is located
- **WHEN** the owner moves a booking to a date 3 weeks ahead that falls on Upcoming page 2
- **THEN** Upcoming page 2 is shown with that row focused and the week panel shows its week

#### Scenario: Move to a free time overlapping the old one
- **WHEN** a 60-minute booking at 10:00 is edited and 10:30 would only overlap the booking itself
- **THEN** 10:30 is offered and saving moves the booking there

#### Scenario: Save fails
- **WHEN** saving is refused with a non-conflict error
- **THEN** the message is shown above the actions as an alert and every field keeps its value

### Requirement: Balance is recorded from the booking dialog
The booking dialog SHALL offer Record balance only when `balance_due` is above 0, confirm it in the same dialog with Back as the other actions, and label the payment from the amount paid and the balance due.

#### Scenario: Record balance
- **WHEN** the owner opens a $120 booking whose $30 deposit is paid, chooses Record balance, sees the amount "$90" in the confirmation and confirms
- **THEN** `POST bookings/{id}/balance` is called once, the toast reads "Balance recorded", Payment reads "$120 · Paid" and Remaining balance and Record balance are gone

#### Scenario: Balance recorded elsewhere
- **WHEN** Record balance is confirmed and the server answers 422
- **THEN** the dialog stays open on the confirmation with the server message as an alert

### Requirement: Bookings record how they were made and cancelled
A booking SHALL store whether it came from the booking form or from the owner. When it becomes cancelled it SHALL store the UTC time and whether the owner or the client cancelled it, and SHALL clear both if it is confirmed again. The booking dialog SHALL show them.

#### Scenario: Client cancels online
- **WHEN** a client cancels a booking through the manage link
- **THEN** the dialog shows when it was cancelled and that the client did it

#### Scenario: Owner cancels by editing
- **WHEN** the owner sets a booking's status to cancelled while editing it
- **THEN** it is stored as cancelled by the owner

#### Scenario: Booked by the owner
- **WHEN** the owner adds a booking in the admin
- **THEN** the dialog shows that the owner added it, and on which date

### Requirement: Slot checks stay fast as history grows
Checking whether a time is free SHALL read only bookings that end after the checked start, less the longest buffer, however many past bookings exist.

#### Scenario: Large history
- **WHEN** 10,000 past bookings exist and a time next week is checked
- **THEN** the query plan uses an index on status and end time and does not scan the table
