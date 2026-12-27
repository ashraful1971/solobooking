# admin-dashboard Specification

## Purpose

TBD - created by archiving change laravel-style-core. Update Purpose after archive.

## Requirements

### Requirement: Dashboard revenue is money received
`GET /dashboard/statistics` SHALL report `totals.received` as the sum of completed payments received in the
requested business-local period (default `last_7_days`), in integer minor units, and `totals.received` SHALL equal the sum of
`days[].received`. A payment counts on the business-local day it was completed (`data.paid_at`, else `updated_at`).

#### Scenario: Old and refunded money is excluded
- **WHEN** completed payments of 2000 (today), 700 (3 days ago) and 5000 (10 days ago) exist, plus a pending and a refunded payment today, and an approved booking worth 9000
- **THEN** `GET /dashboard/statistics` (default range) returns `totals.received` 2700 equal to the sum of the seven `days[].received`

#### Scenario: Longer period includes older money
- **WHEN** the same data is requested with `range=last_30_days`
- **THEN** `totals.received` is 7700

#### Scenario: Not signed in as an admin
- **WHEN** a user without `manage_options` requests `GET /dashboard/statistics`
- **THEN** the response is 403

### Requirement: Timestamps are UTC
`created_at` and `updated_at` of every plugin table SHALL be written in UTC regardless of the database session timezone, so expiry, reminders and trends are correct.

#### Scenario: Non-UTC database session
- **WHEN** the database session timezone is -06:00
- **THEN** a new booking's `created_at` equals UTC now

#### Scenario: Services in a non-UTC session
- **WHEN** a service is created and changed while the database session timezone is -06:00
- **THEN** its `created_at` and `updated_at` are in UTC

### Requirement: Revenue nets out partial refunds
Received money SHALL subtract the refunded amount (`refunded_amount`) recorded on completed payments, in `days[].received`
and `totals.received`, using the same definition of net receipts and the same receipt time (`paid_at`) as the Payments screen.

#### Scenario: Partial refund
- **WHEN** a 2000 payment completed today has 500 refunded
- **THEN** today's `received` is 1500 and `totals.received` counts 1500

#### Scenario: Refund after the period
- **WHEN** a payment completed inside the period is partially refunded later
- **THEN** it still counts on its `paid_at` day, net of the refund

#### Scenario: Same figure as Payments
- **WHEN** the dashboard's last 7 days and the Payments summary for `period=last_7_days` are computed on the same data
- **THEN** `totals.received` equals `received.amount`

### Requirement: Day summary endpoint
`GET /dashboard` SHALL return `now` (UTC, `Z`), `business_tz`, `today`, `owner`, `today_bookings`, `upcoming_bookings` (limit 10),
and `attention`. `today_bookings` SHALL hold every slot-holding booking starting in the business-local day, finished and in-progress included.
Each booking SHALL carry contact, UTC times, `service`, `duration`, `buffer_minutes` and `payment`. The legacy count, revenue, `trends` and `setup` keys SHALL NOT be returned.

#### Scenario: In-progress booking
- **WHEN** a booking started 10 minutes ago and ends in 20
- **THEN** it is in `today_bookings` with `start_utc <= now < end_utc`

#### Scenario: Business-local day boundary
- **WHEN** the business zone is America/New_York and it is 2026-12-20 03:00 UTC (22:00 on the 19th local)
- **THEN** `today` is `2026-12-19` and a booking at 2026-12-19 15:00 local is in `today_bookings`, one at 2026-12-20 10:00 local is in `upcoming_bookings`

#### Scenario: Cancelled and expired bookings
- **WHEN** a cancelled, a rejected and an expired booking exist today
- **THEN** none appears in `today_bookings` or `upcoming_bookings`

#### Scenario: Owner name
- **WHEN** the option `name` is empty
- **THEN** `owner.name` is the current user's display name

#### Scenario: Forbidden
- **WHEN** a user without `manage_options` requests it
- **THEN** the response is 403

### Requirement: Needs attention list
`attention.items` SHALL list at most five slot-holding bookings that are `pending` (card checkout in flight) or `approved`,
already finished and whose cash payment is still pending, oldest first, each with `reason` `pending` or `cash_due`;
`attention.total` SHALL count all matches before the limit. Upcoming unpaid cash, card payments in flight on approved bookings and
cancelled or expired bookings SHALL NOT be listed. The panel SHALL open the booking drawer, where Mark as paid already exists.

#### Scenario: Matches and limit
- **WHEN** seven finished approved bookings have pending cash and one booking is pending
- **THEN** `total` is 8 and `items` holds the five oldest by start, each with its `reason`

#### Scenario: Upcoming cash is not attention
- **WHEN** an approved booking tomorrow has a pending cash payment
- **THEN** `attention.total` is 0

#### Scenario: Marking cash paid clears it
- **WHEN** the owner marks a listed `cash_due` booking as paid in the drawer
- **THEN** the dashboard refetches, the row disappears, and when it was the last one the panel shows "All caught up" and announces it politely

#### Scenario: Resolved state without motion
- **WHEN** the list becomes empty while reduced motion is on
- **THEN** the "All caught up" state appears with no ray animation

### Requirement: Up next hero
The hero SHALL show the first approved booking that has not ended, from today then upcoming, with a business-clock countdown:
"Up next in N min" (hours shown as "2h 15m" from 60 minutes), "Up next tomorrow", "Up next on <date>", or "In progress · N min left" while running.
Pending bookings SHALL NOT be the hero. With none it SHALL read "All caught up / No upcoming sessions" with no booking buttons.
The countdown SHALL be readable without animation and SHALL NOT be announced every minute.

#### Scenario: Countdown
- **WHEN** an approved booking starts in 15 minutes
- **THEN** the hero reads "Up next in 15 min" with the client name, time range and service

#### Scenario: Minute tick
- **WHEN** a minute passes on the business clock
- **THEN** the countdown text updates without refetching, and the countdown element has `aria-live="off"`

#### Scenario: In progress
- **WHEN** the booking has started and not ended
- **THEN** the hero reads "In progress" and "N min left"

#### Scenario: Day rollover
- **WHEN** the business-local date changes while the page is open
- **THEN** the dashboard queries are invalidated and the header, summary and calendar "today" update

#### Scenario: Tab returns from background
- **WHEN** the tab becomes visible after sleeping through several minutes
- **THEN** the hero recomputes immediately from the business clock

#### Scenario: View booking
- **WHEN** the owner activates View booking
- **THEN** the booking drawer opens for that booking and closing it returns focus to the button

#### Scenario: Hidden Play my day
- **WHEN** there are no bookings today
- **THEN** Play my day is not rendered

#### Scenario: Reduced motion
- **WHEN** the OS requests reduced motion or the Reduce motion preference is on
- **THEN** no glint or shimmer animation runs and the button reads "Preview my day"

### Requirement: Greeting header and summary
The header SHALL show the date tile, a greeting by business-local hour with the owner's first name, a live summary
"N bookings today · Xh Ym with clients" (singular via `_n`, "No bookings scheduled for today" when none), an action slot for the
booking-link tools and a New booking button that opens the booking editor.

#### Scenario: Greeting
- **WHEN** the business-local time is 09:15, 13:00 or 20:00
- **THEN** the greeting starts "Good morning", "Good afternoon" or "Good evening"

#### Scenario: Summary
- **WHEN** today has four bookings of 60, 30, 60 and 45 minutes
- **THEN** the summary reads "4 bookings today · 3h 15m with clients" and is in a polite live region

#### Scenario: New booking
- **WHEN** the owner activates New booking
- **THEN** the booking editor opens and closing it returns focus to the button

#### Scenario: Phone width
- **WHEN** the viewport is 390px wide
- **THEN** the header actions wrap below the title, controls are at least 40px tall and nothing scrolls horizontally

### Requirement: Later today agenda with open gaps
The agenda SHALL list today's bookings that start after now (excluding the hero), or the selected day's bookings, each with time, duration,
avatar, name, service, status badge, price or "Free" and a chevron opening the drawer. Between consecutive rows it SHALL show
"+ <duration> open" when the free time after the previous booking's buffer is at least 15 minutes; activating it opens New booking.
Empty days SHALL read "No more bookings today" or "No bookings for this day".

#### Scenario: Gap honours buffer
- **WHEN** a booking ends 11:30 with a 15 minute buffer and the next starts 13:00
- **THEN** the gap row reads "+ 1h 15m open"

#### Scenario: Short gap hidden
- **WHEN** the free time after the buffer is 10 minutes
- **THEN** no gap row is shown

#### Scenario: Pending badge
- **WHEN** a listed booking is pending
- **THEN** its badge reads "Pending" in the warning tone

#### Scenario: Compact widths
- **WHEN** the viewport is 1200px or narrower
- **THEN** avatar and price columns are hidden and rows still show time, name, service, badge and chevron

#### Scenario: Open a booking by keyboard
- **WHEN** focus is on a row and the owner presses Enter
- **THEN** the drawer opens and Escape returns focus to that row

### Requirement: Month calendar
`GET /dashboard/calendar?from&to` SHALL return, for every date in range (at most 42 days), the slot-holding booking count and the booking hours
(weekly hours, replaced by custom hours, minus time off). The calendar SHALL start weeks on the WordPress start-of-week setting, mark days with
bookings with a dot, today distinctly, closed days muted, support previous/next/Today, select a day (the agenda shows it) and show the selected
day's booking hours with an Edit link to Settings → Availability.

#### Scenario: Counts independent of lists
- **WHEN** 15 bookings exist in the month
- **THEN** each day's count is correct even though the summary lists only today and ten upcoming

#### Scenario: Hours rules
- **WHEN** Monday hours are 09:00–17:00, a custom-hours exception sets one Monday to 10:00–14:00, and a time off blocks 12:00–13:00 that day
- **THEN** that day's hours are 10:00–12:00 and 13:00–14:00; a day fully blocked has no hours

#### Scenario: Range validation
- **WHEN** `from` is after `to`, a date is malformed, or the range exceeds 42 days
- **THEN** the response is 422

#### Scenario: Day selection
- **WHEN** the owner selects Dec 17
- **THEN** the button has `aria-pressed="true"`, the agenda title becomes that date and lists that day's bookings from `GET /dashboard/day`

#### Scenario: Week start
- **WHEN** `start_of_week` is 0 (Sunday)
- **THEN** the first column is Sunday and the grid requests the matching range

#### Scenario: Keyboard hint
- **WHEN** a day button receives keyboard focus
- **THEN** a tooltip names the booking count or "Closed"/"No bookings" and Escape dismisses it

#### Scenario: Calendar load failure
- **WHEN** the calendar request fails
- **THEN** an inline error with Retry appears in the panel and the rest of the dashboard stays usable

### Requirement: Statistics for a period
`GET /dashboard/statistics` SHALL accept `range` (`last_7_days` default, `last_30_days`, `this_month`, `last_month`, `custom` with `from`/`to`) and return
`period`, zero-filled business-local `days[] { date, bookings, received }` and `totals`. New bookings count bookings created in the period whose status is not
`expired`, by creation day. Invalid input, a span over 366 days, or an end date after today SHALL return 422.

#### Scenario: Zero fill
- **WHEN** nothing happened on three of seven days
- **THEN** `days` has seven entries and those three have 0 and 0

#### Scenario: Created, not booked-for
- **WHEN** a booking created yesterday is for next week
- **THEN** it counts yesterday in `bookings`

#### Scenario: Expired checkouts excluded
- **WHEN** an expired card checkout was created today
- **THEN** it is not counted

#### Scenario: Last month
- **WHEN** today is 2026-12-19
- **THEN** `range=last_month` covers 2026-11-01..2026-11-30

#### Scenario: Custom dates in the UI
- **WHEN** the owner picks Custom dates, enters Dec 1 – Dec 10 and applies
- **THEN** the URL gains `range=custom&from=2026-12-01&to=2026-12-10`, the strip shows "Custom dates" and "Dec 1 – 10", and reloading keeps it

#### Scenario: Invalid custom range
- **WHEN** the end date is before the start date
- **THEN** the dialog shows "Choose an end date on or after the start date." and does not close

#### Scenario: Period menu keyboard
- **WHEN** the menu is open and the owner presses ArrowDown then Enter
- **THEN** the next period is applied, the strip's `aria-label` names it and focus returns to the trigger

#### Scenario: Breakdown
- **WHEN** the owner activates View breakdown
- **THEN** a dialog lists every day with new bookings and received money and a Total row equal to the strip totals

#### Scenario: Statistics preference off
- **WHEN** the Booking statistics layout preference is off
- **THEN** the strip is not rendered and no statistics request is made

#### Scenario: Statistics failure
- **WHEN** the statistics request fails
- **THEN** the strip shows a message with Try again and the other panels are unaffected

#### Scenario: Stacked layout
- **WHEN** the viewport is 1000px or narrower
- **THEN** the micro charts are hidden and the totals and View breakdown remain visible

### Requirement: Play my day
The dashboard SHALL offer a day preview dialog stepping through today's bookings and the open gaps between them with the same gap rule as the agenda,
with previous/next, Play/Pause/Replay (3.4 s per stop), Left/Right/Home/End keys, clickable stops, a position counter and a View booking or New booking action.
It SHALL pause when the tab is hidden, when its action opens another surface and when closed, and SHALL return focus to the opener.

#### Scenario: Stops
- **WHEN** today has four bookings with open time between three of the pairs
- **THEN** the dialog has seven stops and the counter reads "1 of 7"

#### Scenario: Keyboard
- **WHEN** the owner presses ArrowRight, then End, then Home
- **THEN** the current stop becomes the second, last and first in turn

#### Scenario: Auto play
- **WHEN** Play is activated
- **THEN** the dialog advances every 3.4 seconds, stops on the last stop and the button reads "Replay"

#### Scenario: Reduced motion
- **WHEN** reduced motion is on
- **THEN** there is no Play button, no auto-advance, the first focus is the Close button and stops change without animation

#### Scenario: View booking from the tour
- **WHEN** the owner activates View booking on a stop
- **THEN** playback pauses, the drawer opens and closing it returns to the same stop

#### Scenario: Phone
- **WHEN** the viewport is 390px wide
- **THEN** the dialog fits the viewport, gap labels and the key hint are hidden and controls stay at least 40px tall

### Requirement: Dashboard loading and failure states
While `GET /dashboard` is loading the page SHALL show a status message and a skeleton of the layout; if it fails it SHALL show
"We couldn't load your dashboard" with Try again. After a successful retry the page SHALL announce "Dashboard loaded" and focus the heading.

#### Scenario: Loading
- **WHEN** the request is pending
- **THEN** "Loading dashboard…" is exposed as a status and the skeleton has `aria-hidden`

#### Scenario: Retry
- **WHEN** the request fails and the owner activates Try again and it succeeds
- **THEN** the dashboard renders, a toast "Dashboard loaded" is announced and focus is on the h1

### Requirement: Dashboard layout and responsiveness
The dashboard SHALL use two columns above 1000px, a single column (hero, agenda, calendar, needs attention, statistics) at 1000px and below,
the V8 compact variants at 1350, 1200, 1100 and 1150–1001, and SHALL NOT scroll horizontally at 390px and above. Layout preference rows
(Booking statistics, Coastal background, Section icons, Reduce motion) SHALL come from the layout preferences menu titled "Dashboard layout".

#### Scenario: Breakpoints
- **WHEN** the page is rendered at 1920x972, 1366x768, 1024, 820 and 390 wide
- **THEN** the column structure matches the rules above and `document.documentElement.scrollWidth` does not exceed the viewport width

#### Scenario: Section icons off
- **WHEN** the Section icons preference is off
- **THEN** panel headings and the period button show no icons

#### Scenario: Localised strings
- **WHEN** the site locale is `de-DE` and the business zone is Europe/Berlin
- **THEN** dates, times, the weekday header and money use that locale and the countdown uses translated plural strings

### Requirement: Dashboard money is in the business currency
`days[].received` and `totals.received` SHALL include only payments in the current business currency.

#### Scenario: Old payments in another currency
- **WHEN** a 2000 USD and a 1000 EUR payment were received today and the business currency is EUR
- **THEN** `totals.received` is 1000
