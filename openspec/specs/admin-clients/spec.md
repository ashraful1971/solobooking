# admin-clients Specification

## Purpose

TBD - created by archiving change add-clients-list. Update Purpose after archive.

## Requirements

### Requirement: Clients list
The admin SHALL have a Clients screen listing one row per distinct customer email (case-insensitive) in non-expired bookings: newest booking's name and phone, email, booking count, last and next booking, total paid. It SHALL paginate on the server, order by nearest upcoming booking first (none last), and search name, email or phone of any of the client's bookings. Last and next use slot-holding bookings only; total paid is the amount received, not prices.

#### Scenario: Same email, different case
- **WHEN** Ana booked twice as `ana@example.com` and once as `Ana@Example.com`
- **THEN** the Clients list shows one row for Ana with 3 bookings

#### Scenario: Contact details of the newest record
- **WHEN** Ana's older booking says phone `111` and her newest booking says name `Ana New`, phone `222`
- **THEN** her row shows `Ana New` and `222`

#### Scenario: Search
- **WHEN** the owner searches "555-01"
- **THEN** only clients with a booking whose name, email or phone matches are listed and the pager total counts only those clients

#### Scenario: Digits-only phone search
- **WHEN** a client's phone is stored as `(555) 010-1` and the owner searches `5550101`
- **THEN** that client is listed

#### Scenario: Default order
- **WHEN** the screen opens and three clients have upcoming bookings tomorrow, today and next week, and a fourth has none
- **THEN** the rows are today, tomorrow, next week, then the client without a next booking, and the Next booking heading is marked ascending

#### Scenario: Expired bookings are ignored
- **WHEN** a client has one approved booking and one expired booking, or only expired bookings
- **THEN** the first client counts 1 booking and the expired booking's payments are excluded from total paid, and the second is not listed

#### Scenario: Paid is what was received
- **WHEN** a booking costs $120 and $30 was received
- **THEN** the client's total paid adds $30, not $120

#### Scenario: Header summary
- **WHEN** 19 clients exist and 8 are returning
- **THEN** the header shows "19 clients · 8 returning" in a polite live region regardless of the active search or filter

### Requirement: Client booking history
Selecting a client SHALL show a profile with name, a client-since line, copyable email and phone, upcoming bookings first then the others newest first (three shown inline), and a View all control opening a history dialog with total paid and, per booking, service, date and time, status, price and the amount paid shown apart from the price. Opening an appointment SHALL use the shared booking drawer. The first row SHALL be selected by default.

#### Scenario: Open a client
- **WHEN** the owner clicks Ana in the Clients list
- **THEN** the panel shows Ana's email, phone and her bookings count "Bookings (3)", and the row reports `aria-pressed="true"`

#### Scenario: Default selection
- **WHEN** the list first loads with at least one client
- **THEN** the first row is selected and its profile is shown

#### Scenario: Three most useful bookings
- **WHEN** Ana has one upcoming booking and three past ones
- **THEN** the panel lists the upcoming booking first, then the two newest past bookings, and "View all" lists all four

#### Scenario: Payments are separate from prices
- **WHEN** Ana's booking costs $120 and $30 was received
- **THEN** its history row shows "$120" as the price and "$30 paid" beneath it, a free booking shows "Free" with no paid line, and the dialog header shows total paid equal to the sum received

#### Scenario: Open an appointment
- **WHEN** the owner clicks a booking in the panel or in the history dialog
- **THEN** the shared booking drawer for that booking opens (the history dialog first closes), and closing it returns focus to the control that opened it

#### Scenario: Client since
- **WHEN** a client's first booking was in November of the current year
- **THEN** the panel reads "Client since November 2026"-style text via `Intl`, and when the first booking is tomorrow it reads "First booking on" followed by that date

#### Scenario: History cap
- **WHEN** a client has more than 500 bookings
- **THEN** the dialog lists the newest 500 and says "Showing the latest 500 bookings."

#### Scenario: Profile load error
- **WHEN** the profile request fails
- **THEN** the panel shows an error with a Retry button, the directory stays usable, and Retry refetches only the profile

#### Scenario: Client no longer exists
- **WHEN** the selected client's bookings are all deleted and the profile request returns 404
- **THEN** the first row of the refreshed list is selected

### Requirement: Clients are admin-only
The clients endpoints (list, profile, export) SHALL require the same admin permission as the rest of the admin API.

#### Scenario: Anonymous request
- **WHEN** an anonymous visitor requests the clients, profile or export endpoint
- **THEN** it is refused with no data

#### Scenario: Non-admin user
- **WHEN** a logged-in subscriber requests the clients export
- **THEN** it is refused with no CSV

### Requirement: Client filters
The Clients screen SHALL offer the filters All clients, Returning and No next booking. Returning SHALL list clients with at least two approved bookings. No next booking SHALL list clients with no upcoming approved or pending booking. Filters and search SHALL be combined and applied on the server before pagination, and the pager SHALL count the filtered match.

#### Scenario: Returning
- **WHEN** Ana has two approved bookings, Bob one approved and one cancelled, and the owner chooses Returning
- **THEN** only Ana is listed, the Returning button reports `aria-pressed="true"` and the pager shows 1 client

#### Scenario: No next booking
- **WHEN** Ana has a future approved booking, Bob only past bookings and Cy only a future cancelled booking, and the owner chooses No next booking
- **THEN** Bob and Cy are listed and Ana is not

#### Scenario: Filter with search across pages
- **WHEN** 12 returning clients exist, 9 of them match the search "an", and the page size is 7
- **THEN** page 1 lists 7 rows, page 2 lists 2, and the pager reads "1–7 of 9 clients" and "1 / 2"

#### Scenario: Changing a filter resets the page
- **WHEN** the owner is on page 2 and chooses Returning
- **THEN** page 1 of the filtered result is shown and the first row is selected

#### Scenario: Returning hint by keyboard
- **WHEN** keyboard focus reaches the Returning button
- **THEN** a tooltip "At least two confirmed bookings" appears and Escape hides it

### Requirement: Client sorting
Every column heading SHALL be a button that sorts the whole result on the server before pagination; the active heading SHALL show and announce its direction. Activating the active heading reverses it; a new heading sorts ascending except Bookings, Last booking and Total paid, which start descending. Clients without a last or next booking SHALL always come last.

#### Scenario: Reverse the active heading
- **WHEN** the owner activates Next booking while it is ascending
- **THEN** upcoming bookings are ordered furthest first, clients without one are still last, and the heading's name is "Sort by Next booking, currently descending"

#### Scenario: New heading direction
- **WHEN** the owner activates Total paid
- **THEN** clients are ordered by most paid first and the heading shows a descending indicator

#### Scenario: Sort by name uses the newest record
- **WHEN** a client's older bookings say `Zed` and the newest says `Amy`, and the owner sorts by Client ascending
- **THEN** the client is placed under `Amy`

#### Scenario: Sorting spans pages
- **WHEN** the owner sorts 12 clients by Total paid descending
- **THEN** page 2 starts with the 8th highest payer and no client appears on two pages

#### Scenario: Tie break
- **WHEN** two clients have the same number of bookings
- **THEN** they are ordered by name ascending on every request

### Requirement: Clients list API contract
`GET clients` SHALL accept `page`, `per_page` (1–100), `search` (≤ 100 characters), `filter` (`all|returning|unbooked`), `sort` (`name|count|last|next|paid`) and `direction` (`asc|desc`). Search, filter and sort SHALL be applied before pagination, `total` SHALL count the filtered match, and the response SHALL carry unfiltered `meta.clients`, `meta.returning` and the business-local `meta.today`. Invalid parameter values SHALL be refused with 422.

#### Scenario: Totals and sort before pagination
- **WHEN** 12 clients exist and the request is `sort=paid&direction=desc&per_page=5&page=3`
- **THEN** `total` is 12, `count` is 2, `has_more` is false and the two rows are the two lowest payers

#### Scenario: Filters and meta
- **WHEN** 5 clients exist, 2 returning, and the request is `filter=returning&search=ana`
- **THEN** `total` counts only returning clients matching "ana" while `meta.clients` is 5 and `meta.returning` is 2

#### Scenario: Per page cap
- **WHEN** `per_page=101` or `per_page=0` is requested
- **THEN** the response is 422 and no data is returned

#### Scenario: Unknown sort or filter
- **WHEN** `sort=email;DROP` or `filter=vip` is requested
- **THEN** the response is 422

#### Scenario: Page past the end
- **WHEN** `page=9` is requested and only 12 clients match
- **THEN** `results` is empty and `total` is 12

### Requirement: Client profile endpoint
`GET clients/profile?email=` SHALL return the client's aggregates, their non-expired bookings newest first with payment, service name and an `upcoming` flag, and the service Book again should offer: the booking type of the client's latest past slot-holding booking, else of their next upcoming slot-holding booking, else of their newest booking. It SHALL answer 404 when the email has no non-expired booking and match the email case-insensitively.

#### Scenario: Case-insensitive match
- **WHEN** Ana booked as `ana@example.com` and `Ana@Example.com` and the profile is requested for `ANA@example.com`
- **THEN** both bookings are returned newest first

#### Scenario: Rebook service
- **WHEN** a client's latest past approved booking was "Strategy session" and a later booking was cancelled for "Discovery call"
- **THEN** `rebook_booking_type_id` is the Strategy session's id

#### Scenario: Only upcoming bookings
- **WHEN** a client has no past booking and two future approved ones
- **THEN** `rebook_booking_type_id` is that of the earlier future booking

#### Scenario: Unknown client
- **WHEN** the email has only expired bookings
- **THEN** the response is 404

#### Scenario: Upcoming flag
- **WHEN** a booking starts in one hour and holds its slot, another started yesterday, and a third starts tomorrow but is cancelled
- **THEN** only the first and none of the others has `upcoming: true`

### Requirement: Book again
The profile SHALL offer **Book again**, opening the shared new-booking dialog with the client's contact details and their rebook service if still active (else the first active service), no time chosen and no notes copied. The header **New booking** SHALL open it empty. A created booking's client SHALL then be selected with filter and search cleared.

#### Scenario: Prefill
- **WHEN** the owner chooses Book again for Jordan, whose last service "Strategy session" is active and whose earlier booking had notes "Prefers mornings"
- **THEN** the drawer shows Jordan's name, email and phone, "Strategy session" selected, no time chosen and an empty notes field

#### Scenario: Service no longer active
- **WHEN** the client's last service has been hidden
- **THEN** the drawer opens with the first active service selected and contact details still filled in

#### Scenario: First-time client
- **WHEN** the owner chooses New booking in the header
- **THEN** the drawer opens with every field empty

#### Scenario: Created booking selects the client
- **WHEN** the owner books Mia, a brand new client, while filtered to Returning with a search typed
- **THEN** the filter returns to All clients, the search is cleared, page 1 is shown, Mia's profile is open and the list and summary include her

#### Scenario: Loading profile
- **WHEN** the profile has not loaded yet
- **THEN** Book again is disabled (`aria-disabled="true"`) and enables as soon as the profile arrives

### Requirement: Copy contact details
Each contact row in the profile SHALL copy its value to the clipboard on activation, announce "Email copied" or "Phone number copied" in a toast, and show a check icon for about two seconds. When the clipboard is unavailable a dialog with a selected, read-only field SHALL let the owner copy manually. The phone row SHALL be omitted when the client has no phone.

#### Scenario: Copy email
- **WHEN** the owner activates the email row
- **THEN** the clipboard holds the email, a toast says "Email copied" and the row's icon is a check for about 1.8 seconds

#### Scenario: Clipboard blocked
- **WHEN** the browser refuses the clipboard write
- **THEN** a dialog titled "Copy email" opens with the address selected in a read-only input, Escape closes it and focus returns to the row

#### Scenario: No phone
- **WHEN** a client has no phone number
- **THEN** only the email row is shown

#### Scenario: Accessible name
- **WHEN** a screen reader reaches the email row
- **THEN** its name is "Copy email, jordan@example.com"

### Requirement: Client export
The Export CSV action SHALL download every client matching the current search, filter and sort across all pages, from the same server query as the list, with columns Client, Email, Phone, Bookings, Last booking, Next booking and Total paid (currency). Formula-capable cells SHALL be neutralised like the bookings export. The action SHALL be disabled when nothing matches and a toast SHALL confirm a download.

#### Scenario: Exports the full match
- **WHEN** 12 clients exist, the filter is Returning (5 clients) and the owner exports
- **THEN** the file has a BOM, a header row and 5 data rows in the current sort order, named `solo-booking-clients-<date>.csv`

#### Scenario: Same query as the list
- **WHEN** the search is "ana", the sort is Total paid descending and the owner exports
- **THEN** the rows equal the list's `total` rows in the list's order

#### Scenario: Formula injection
- **WHEN** a client is named `=HYPERLINK("http://x")` or has the phone `+1 555 0100`
- **THEN** those cells start with an apostrophe in the CSV

#### Scenario: Money and dates
- **WHEN** a client paid 12050 cents and their next booking is 2026-12-21 09:30 business-local
- **THEN** the row has `120.50` and `2026-12-21 09:30`

#### Scenario: Nothing to export
- **WHEN** no client matches the search
- **THEN** Export CSV is disabled

#### Scenario: Export fails
- **WHEN** the export request fails
- **THEN** an error toast "Couldn't export clients" is announced, no file is downloaded and the button is usable again

### Requirement: Clients screen states
The Clients screen SHALL show a skeleton while loading, a retryable error when the list fails to load, the V8 first-run state "Your first client starts here" with a New booking action (and no Export CSV) when no client exists, and "No matching clients" with a Clear filters action when search or filters match nothing. Column headings, pager and export SHALL be hidden or disabled when there is nothing to show, and the profile panel SHALL be hidden (the directory spanning the full width).

#### Scenario: Loading
- **WHEN** the list request is pending
- **THEN** seven skeleton rows are shown in place of the rows and the headings stay visible

#### Scenario: Load error
- **WHEN** the list request fails
- **THEN** an error with a Retry button replaces the rows, Retry refetches, and the header and filters remain usable

#### Scenario: First client
- **WHEN** no booking exists
- **THEN** "Your first client starts here" and "Each booking adds the client’s contact details and appointment history automatically." are shown with a New booking button that opens the empty drawer, and the summary reads "0 clients · 0 returning"

#### Scenario: No matching clients
- **WHEN** the search matches nothing
- **THEN** "No matching clients" and "Try another name, email address or phone number." are shown with Clear filters, which resets the search and filter to All clients and keeps the sort

#### Scenario: Page emptied by a refresh
- **WHEN** the owner is on page 3 and a refetch returns no rows but a positive total
- **THEN** the last page with rows is shown

### Requirement: Clients responsive layout
The Clients screen SHALL follow the V8 breakpoints: columns tighten at 1250px and narrower, Last booking hides at 1155–1001px and at 850px and narrower, phone replaces email at 1110–1001px and at 630px and narrower, the profile stacks below the directory at 1000px and narrower, Bookings hides at 630px and narrower and Total paid at 375px and narrower. There SHALL be no horizontal page scroll at 390px or wider and controls SHALL be at least 40px tall at 782px and narrower.

#### Scenario: Desktop 1366
- **WHEN** the screen is opened at 1366×768 with 7 clients
- **THEN** all five columns and the profile column are visible side by side

#### Scenario: 1024
- **WHEN** the screen is opened at 1024px
- **THEN** the Last booking column is hidden, phone numbers replace emails under names and the profile is beside the directory

#### Scenario: 820
- **WHEN** the screen is opened at 820px
- **THEN** the profile is below the directory, Last booking is hidden and selecting a row scrolls the profile into view

#### Scenario: Phone 390
- **WHEN** the screen is opened at 390×844
- **THEN** each row shows name, phone, next booking and total paid, there is no horizontal page scroll, and the history dialog fits the viewport with wrapped identity

#### Scenario: Very narrow
- **WHEN** the viewport is 375px wide
- **THEN** only the name and next booking columns remain in each row

### Requirement: Clients motion and keyboard access
The Clients screen SHALL animate the profile when the selected client changes and fade row hovers, with no animation under reduced motion (OS or Reduce motion preference). Every control SHALL be keyboard operable with a visible focus ring, and dialogs SHALL trap focus, close on Escape and return focus to their trigger.

#### Scenario: Profile animation
- **WHEN** the owner selects another client with motion allowed
- **THEN** the portrait and name run their 200–240 ms entrance animations and the visits stagger by 40 ms

#### Scenario: Reduced motion
- **WHEN** reduced motion is emulated or the Reduce motion preference is on
- **THEN** the portrait, name, visits and row transitions have no animation or transition and the profile still changes

#### Scenario: Keyboard flow
- **WHEN** the owner tabs to a row, presses Enter, tabs to View all and presses Enter, then Escape
- **THEN** the profile selects, the history dialog opens, and Escape closes it with focus back on View all

#### Scenario: Sort by keyboard
- **WHEN** the owner focuses Total paid and presses Space
- **THEN** the list re-sorts and the heading's accessible name reflects the new direction

### Requirement: Client totals are in the business currency
A client's total paid, in the list, the profile, sorting and the export, SHALL include only bookings in the current business currency.

#### Scenario: Client with two currencies
- **WHEN** a client paid 5000 in USD and 3000 in EUR and the business currency is EUR
- **THEN** the total paid is 3000 EUR and both bookings appear in the client's history in their own currency

### Requirement: Client lookup uses the email index
Opening a client's profile SHALL find their bookings through the index on email, ignoring case.

#### Scenario: Different case
- **WHEN** bookings exist for `Ana@Example.com` and `ana@example.com` and either profile is opened
- **THEN** both bookings are returned and the query plan uses the email index
