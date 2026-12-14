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
Filtering the admin Bookings list by status tab SHALL return all matching bookings across every
page, not only those on the currently loaded page.

#### Scenario: Filtering by status with results on multiple pages
- **WHEN** an admin has bookings with a given status spread across more than one page and
  selects that status's tab
- **THEN** the list shows bookings from across the full dataset for that status, paginated as
  needed, not just the ones from the previously-loaded page

### Requirement: Status tab counts reflect the full dataset
Each status tab's displayed count SHALL reflect the true total number of bookings with that
status across the entire dataset, not just the currently loaded page.

#### Scenario: Count accuracy with multiple pages
- **WHEN** an admin has bookings with a given status spread across more than one page
- **THEN** that status tab's displayed count equals the true total, not the count within a
  single page

### Requirement: Pagination controls remain usable at scale
The Bookings list's pagination control SHALL remain usable and compact regardless of how many
total pages exist, rather than rendering one control per page unconditionally.

#### Scenario: Large number of pages
- **WHEN** the Bookings list has enough total bookings to produce dozens of pages
- **THEN** the pagination control shows a bounded, navigable set of page controls (for example
  first, last, and a window around the current page), not one button per page

### Requirement: Consistent loading, error and empty states
Every admin screen that loads server data SHALL show a skeleton while loading, a plain-language
error with a retry action if the request fails, and a helpful empty state when there is nothing
to show.

#### Scenario: Request fails
- **WHEN** the bookings request fails
- **THEN** the list area shows an error message with a "Try again" button that re-runs the request

#### Scenario: No matching bookings
- **WHEN** a filter or search matches no bookings
- **THEN** the list shows an empty state suggesting a different filter or search

### Requirement: Changes refresh dependent data
After a booking is edited, cancelled or deleted, the bookings list, status counts, dashboard,
payments list and cached slot availability SHALL refresh without a page reload.

#### Scenario: Cancelling a booking
- **WHEN** an owner cancels a booking from the drawer
- **THEN** the drawer closes and the list and tab counts reflect the new status

### Requirement: Locale-aware formatting
Dates, times and money in the admin SHALL be formatted with the site locale and the configured
currency rather than fixed English patterns.

#### Scenario: Non-English site locale
- **WHEN** the site language is German
- **THEN** booking dates, times and amounts use German formatting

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
Booking responses SHALL include `payment` as `{id, method, status, amount}` or null.

#### Scenario: List and detail
- **WHEN** bookings are listed or fetched
- **THEN** each includes its payment without extra requests

### Requirement: Admin slot lookup is not rate limited
`GET /admin/slots?booking_type_id=&month=YYYY-MM` SHALL return a month of slots in the public
shape, for admins only. Users with `manage_options` SHALL bypass public rate limits.

#### Scenario: Busy admin
- **WHEN** an admin loads many months in a minute
- **THEN** no request is answered 429

### Requirement: Setup status
`GET /dashboard` SHALL include `setup` with `has_service`, `has_availability`, `has_booking_page`,
`booking_page_url` and `payments_ready`. `POST /setup/booking_page` SHALL create, or return, one
published page titled "Book an appointment" containing the shortcode.

#### Scenario: Repeated page creation
- **WHEN** the endpoint is called twice
- **THEN** one page exists and both calls return its URLs

### Requirement: Owners can add a booking
A New Booking drawer (Dashboard and Bookings) SHALL collect service, date and slot (from `admin/slots`),
client name, email, phone, optional notes, paid or not paid (only when a payment is due) and whether to
email the client, validating inline before posting `bookings`.

#### Scenario: Slot conflict
- **WHEN** the server rejects the slot
- **THEN** its message is shown, slots are refetched and the drawer stays open

### Requirement: Payment status and Mark as paid
The booking drawer SHALL show the payment status (Paid, Unpaid, Refunded, Failed, No payment due) with
method and amount, and a Mark as paid action while a payment is pending, which refreshes the drawer.

#### Scenario: Mark as paid
- **WHEN** the owner clicks Mark as paid on an unpaid booking
- **THEN** the drawer shows Paid and the button disappears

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

### Requirement: Admin cannot set Pending
The booking drawer SHALL offer "Pending" only when the booking is already pending.

#### Scenario: Approved booking
- **WHEN** the owner edits an approved booking
- **THEN** the status choices are Approved and Cancelled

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
Deleting a booking whose payment is completed SHALL fail with 422 and the message "This booking has
a recorded payment. Cancel it instead to keep your payment records accurate." Other deletions SHALL
remove the booking's payment row in the same transaction. The UI SHALL disable Delete and show that message.

#### Scenario: Paid booking
- **WHEN** the owner opens a booking with a completed payment
- **THEN** Delete is disabled with the explanation

### Requirement: Export bookings as CSV
The owner SHALL be able to download all bookings that match the current Bookings status filter and search as a CSV file with a header row and one row per booking.

#### Scenario: Export filtered bookings
- **WHEN** the owner filters Bookings by "Confirmed" and clicks Export CSV
- **THEN** a file named `solo-booking-bookings-YYYY-MM-DD.csv` downloads containing only confirmed bookings, across all pages

#### Scenario: Only the owner can export
- **WHEN** a request to the export endpoint has no admin session
- **THEN** it is refused and no data is returned

### Requirement: Spreadsheet-safe CSV
Exported cells SHALL be quoted per RFC 4180, the file SHALL start with a UTF-8 BOM, and any cell beginning with `=`, `+`, `-`, `@`, tab or carriage return SHALL be prefixed with `'`.

#### Scenario: Formula in a customer name
- **WHEN** a booking's customer name is `=HYPERLINK("http://x")`
- **THEN** the exported cell is `'=HYPERLINK(""http://x"")` inside quotes and is not run as a formula
