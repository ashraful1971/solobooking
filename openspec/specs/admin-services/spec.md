# admin-services Specification

## Purpose

TBD - created by archiving change v8-services. Update Purpose after archive.

## Requirements

### Requirement: Services screen header and summary
The Services screen SHALL show the services mark, the title "Services", a polite live summary
"N active · M hidden" computed from the whole catalogue, and the actions Client preview and New
service.

#### Scenario: Summary
- **WHEN** the catalogue has 4 active and 1 hidden service
- **THEN** the summary reads "4 active · 1 hidden", even while the Hidden tab or a search is applied

#### Scenario: Summary updates after hiding
- **WHEN** the owner hides an active service
- **THEN** the summary becomes "3 active · 2 hidden" and the summary region is `aria-live=polite`

#### Scenario: Header wraps on narrow screens
- **WHEN** the viewport is 820px wide
- **THEN** the header actions sit below the title without horizontal scroll

### Requirement: Service list with tabs and search
The list panel SHALL offer the tabs All services, Active and Hidden and a "Search services" field;
both SHALL be applied by the server, search SHALL be debounced, changing either SHALL return to
page 1, and a pager SHALL appear only when more than one page exists. Rows SHALL show a letter tile
(first grapheme of the name, upper-cased, persisted colour), name, a meta line (buffer and deposit),
duration, price or "Free", the active switch and a "…" menu, newest service first.

#### Scenario: Tabs
- **WHEN** the owner chooses Hidden
- **THEN** only inactive services are listed, the tab has `aria-pressed=true`, and the first row is selected

#### Scenario: Search
- **WHEN** the owner types "web" in the search field
- **THEN** after the debounce only services whose name contains "web" (case-insensitive) are listed and the pager is hidden

#### Scenario: Tile
- **WHEN** a service is named "élan studio"
- **THEN** its tile shows "É" and keeps its colour after the service is renamed to "Zen"

#### Scenario: Free price
- **WHEN** a service has price 0
- **THEN** the row shows "Free"

#### Scenario: Muted hidden row
- **WHEN** a service is inactive
- **THEN** its name, duration and price are shown in the muted colour

#### Scenario: Server paging
- **WHEN** 130 services exist
- **THEN** the screen requests `per_page=100`, shows 100 rows and a pager, and page 2 shows the remaining 30

### Requirement: Selection and details panel
Exactly one service SHALL be selected at a time (by id), the first listed one by default, and the
details panel SHALL show its coastal banner with an Active or Hidden badge, name, description (line
breaks preserved), Edit service and Duplicate buttons, and, for a hidden service, the note "Clients
can’t book this service while it’s hidden." The panel SHALL also show "Time on calendar" and the
price breakdown described in the next requirement.

#### Scenario: Hidden service note
- **WHEN** a hidden service is selected
- **THEN** the badge reads Hidden and the note "Clients can’t book this service while it’s hidden." is shown

### Requirement: Time on calendar and price breakdown
"Time on calendar" SHALL show the total of duration plus effective buffer and a bar of session and
buffer proportional to their minutes with a legend. The breakdown SHALL show "Service price",
"Deposit" (labelled with the percentage for percent deposits, "None" when the price is above 0 and
there is no deposit) and "Remaining balance", computed from integer cents.

#### Scenario: Deposit maths
- **WHEN** a 120.00 service has a 25% deposit
- **THEN** the panel shows Service price $120.00, "Deposit (25%)" $30.00, Remaining balance $90.00

#### Scenario: Fixed deposit
- **WHEN** a 150.00 service has a fixed 50.00 deposit
- **THEN** the panel shows "Deposit" $50.00 and Remaining balance $100.00

#### Scenario: Free service
- **WHEN** a service is free
- **THEN** the panel shows Service price "Free" and no Deposit or Remaining balance rows

#### Scenario: Effective buffer
- **WHEN** a 60 minute service has no own buffer and the default buffer is 10
- **THEN** Time on calendar shows "1h 10m" with a 60 min session and a 10 min buffer segment

#### Scenario: No buffer
- **WHEN** neither the service nor the default has a buffer
- **THEN** the bar has one segment and the legend shows "No buffer"

#### Scenario: Selection survives reordering
- **WHEN** the owner selects a service and then a new service is created above it
- **THEN** the same service stays selected

#### Scenario: Selection falls back
- **WHEN** the selected service no longer matches the current tab or search
- **THEN** the first listed service is selected, and if the list is empty no details panel is shown

#### Scenario: Small screen scroll
- **WHEN** the viewport is 1000px or narrower and the owner selects a row
- **THEN** the details panel is scrolled into view (instantly when reduced motion is on)

### Requirement: Empty, no-match, loading and error states
The list SHALL distinguish an empty catalogue ("No services yet" with a New service button, details
panel hidden, list panel full width) from no matches ("No matching services" with Clear filters),
show a skeleton while loading, and an error state with Retry when the first load fails.

#### Scenario: Empty catalogue
- **WHEN** `counts.all` is 0
- **THEN** "No services yet" and a "New service" button are shown and the details panel is absent

#### Scenario: No matches
- **WHEN** a search matches nothing but services exist
- **THEN** "No matching services" and "Clear filters" are shown; activating it resets the tab to All services and clears the search without losing records

#### Scenario: Load error
- **WHEN** the list request fails
- **THEN** an error state with the message and a Retry button is shown, and Retry refetches

#### Scenario: Refresh error keeps data
- **WHEN** a refetch fails while rows are displayed
- **THEN** the rows stay and an error toast appears

#### Scenario: Loading
- **WHEN** the first load is pending
- **THEN** skeleton rows are shown and the summary is empty

### Requirement: Active switch
The active switch SHALL save visibility through `PUT booking_types/{id}`, be disabled and busy
until the server responds, never change optimistically, and report the result with a toast.

#### Scenario: Hide
- **WHEN** the owner turns an active service off
- **THEN** the service is saved inactive, the toast reads "Service hidden · Existing bookings are unchanged" and the service disappears from the visitor form

#### Scenario: Show
- **WHEN** the owner turns a hidden service on
- **THEN** the toast reads "Service visible to clients"

#### Scenario: Save rejected
- **WHEN** the server rejects the save (for example a deposit below the card minimum)
- **THEN** the switch stays unchanged and an error toast shows the server message

#### Scenario: Row leaves the tab
- **WHEN** a service is hidden while the Active tab is selected
- **THEN** the row leaves the list and focus moves to the Active tab

#### Scenario: Keyboard
- **WHEN** the owner focuses the switch and presses Space
- **THEN** it toggles as above and keeps focus when the row stays

### Requirement: Row menu
Each row SHALL have a "More actions for <name>" menu with Edit service, Duplicate, Hide service or
Show service, and Delete service only when `bookings_count` is 0.

#### Scenario: Booked service
- **WHEN** a service with bookings has its menu open
- **THEN** Delete service is not offered and Hide service is

#### Scenario: Keyboard
- **WHEN** the menu is open and the owner presses ArrowDown, ArrowUp and Escape
- **THEN** focus moves between items, wraps, and Escape closes the menu returning focus to the "…" button

### Requirement: Edit service dialog
New service and Edit service SHALL open one dialog with name, description, duration, price, buffer
after session, deposit (type and amount), a live estimate of calendar time and deposit, a
"Questions for clients" section, and an Active switch. The server stays authoritative: its message
SHALL be shown in an alert inside the dialog without losing the draft.

#### Scenario: New service defaults
- **WHEN** the owner chooses New service
- **THEN** the dialog is titled "New service", Duration is 60 min, Active is on, there are no questions and "Create service" is the submit button

### Requirement: Service form validation
Price and deposit SHALL be validated inline (unreadable or over 1000000.00 amounts, percent not an
integer 1–100, fixed deposit above the price) and an error SHALL disable saving. A free service
SHALL have its deposit forced to None.

#### Scenario: Create
- **WHEN** the owner fills a name and price 25.50 and chooses "Create service"
- **THEN** `POST booking_types` is sent with price 2550, the dialog closes, the toast reads "Service created", the new service is selected and its row focused

#### Scenario: Edit loads stored values
- **WHEN** a service with a fixed 50.00 deposit is edited
- **THEN** Deposit shows "Fixed amount" with 50.00, and a stored zero deposit shows "No deposit"

#### Scenario: Saved row hidden by filters
- **WHEN** a new inactive service is saved while the Active tab is selected
- **THEN** the filters reset to All services with an empty search and the new service is selected

#### Scenario: Inline money errors
- **WHEN** the owner types 1e400, abc or 99999999 in Price
- **THEN** an inline alert shows and "Create service" is disabled; a valid amount clears it

#### Scenario: Deposit label and bounds
- **WHEN** the owner selects Percentage
- **THEN** the field is labelled "Deposit (%)" and accepts only whole numbers 1–100; selecting Fixed amount relabels it "Deposit (USD)" and rejects amounts above the price

#### Scenario: Estimate
- **WHEN** duration 60, buffer 15, price 120.00 and a 25% deposit are chosen
- **THEN** the estimate reads "1h 15m on your calendar · $30.00 deposit"

#### Scenario: Free price disables deposit
- **WHEN** the price is empty or 0
- **THEN** the Deposit select is disabled and set to No deposit

#### Scenario: Server rejection
- **WHEN** the server answers 422 "The deposit cannot be more than the price."
- **THEN** the dialog stays open with that message in an alert and all fields keep their values

#### Scenario: Unlisted stored value
- **WHEN** a service with a 50 minute duration is edited
- **THEN** the Duration select includes "50 min" and saving without touching it keeps 50

#### Scenario: Default buffer label
- **WHEN** the default buffer is 10
- **THEN** the buffer option for 0 reads "Default (10 min)"

#### Scenario: Keyboard and focus
- **WHEN** the dialog opens, the owner presses Tab repeatedly, then Escape
- **THEN** focus stays inside the dialog, starts on Service name, and Escape closes it returning focus to the opener

#### Scenario: Phone
- **WHEN** the viewport is 390px wide
- **THEN** the dialog fits without horizontal scroll and the field pairs stack in one column

### Requirement: Duplicate as an inactive draft
Duplicate SHALL open the editor titled "Duplicate service" with the source's editable fields,
the name suffixed " (copy)" (total at most 255 characters) and selected, Active off, and without
id, booking count or tile colour; nothing SHALL be saved until the owner confirms.

#### Scenario: Duplicate
- **WHEN** the owner duplicates "Strategy session"
- **THEN** the dialog shows "Strategy session (copy)", the same duration, price, buffer, deposit, Active off, and saving creates a new hidden service with its own tile colour while the original is unchanged

#### Scenario: Cancel
- **WHEN** the owner cancels the duplicate dialog
- **THEN** no request is sent

### Requirement: Delete only unbooked services; hide the rest
Delete service SHALL ask for confirmation ("Delete service?" naming the service, "This can’t be
undone."), disable repeated confirmation while running, and report the server outcome.

#### Scenario: Delete unbooked
- **WHEN** the owner confirms deleting a service without bookings
- **THEN** the toast reads "Service deleted", the row is removed and the next service is selected and focused

#### Scenario: Cancel confirmation
- **WHEN** the owner cancels the confirmation
- **THEN** the service remains and focus returns to the row menu button

#### Scenario: Archived by the server
- **WHEN** the service gained a booking after the list loaded and the server answers `archived: true`
- **THEN** the toast shows the server message and the row remains as Hidden

#### Scenario: Delete fails
- **WHEN** the delete request fails
- **THEN** the dialog stays open with an alert showing the error and the service remains

### Requirement: Client preview
Client preview SHALL open a dialog "Client preview" listing the active services in visitor order
with name, duration, price or Free, a single-open expandable description and deposit line, an
intro "Choose a service" with the owner's first name when set, and the note "Preview only.
Bookings are disabled."; it SHALL NOT request availability, slots or payment endpoints.

#### Scenario: Only active services
- **WHEN** one of three services is hidden and the owner opens Client preview
- **THEN** two services are listed in id order and the hidden one is absent

#### Scenario: Expand
- **WHEN** the owner activates a service row
- **THEN** its description and "$30.00 deposit at booking" (when a deposit exists) show, the previously open row collapses, and the trigger has `aria-expanded`

#### Scenario: No services
- **WHEN** no service is active
- **THEN** "No services are available to book." is shown

#### Scenario: No side effects
- **WHEN** the preview is open
- **THEN** no request is made to `bookings/slots`, `admin/slots`, `bookings/book` or `nonce`

#### Scenario: Preview error
- **WHEN** loading the preview fails
- **THEN** an error state with Retry is shown inside the dialog

#### Scenario: Focus
- **WHEN** the preview closes
- **THEN** focus returns to the Client preview button

### Requirement: Responsive layout
The screen SHALL follow the V8 breakpoints: side-by-side list and details above 1000px, stacked
with a horizontal details panel at 1000px and below, a single-column details panel at 870px and
below and a compact row at 630px and below, with no horizontal page scroll at 390px.

#### Scenario: Two columns
- **WHEN** the viewport is 1366×768
- **THEN** the details panel is to the right of the list and its width is between 300px and 422px

#### Scenario: Stacked
- **WHEN** the viewport is 1024px wide
- **THEN** the list and details are side by side with a 322px or narrower details column, and at 1000px they stack with the banner beside the details text

#### Scenario: Phone rows
- **WHEN** the viewport is 390px wide
- **THEN** column labels and the meta line are hidden, the search field is full width, and each row keeps its switch and menu button at least 40px square

### Requirement: Motion respects the reduced-motion preference
Selection, tab, switch, bar and menu animations SHALL not run when the OS reduce-motion setting or
the Reduce motion layout preference is on, and the final state SHALL be shown immediately.

#### Scenario: Reduced motion
- **WHEN** reduce motion is on and a different service is selected
- **THEN** the Time on calendar bars have no running animation and show their final widths

#### Scenario: Normal motion
- **WHEN** reduce motion is off and a service is selected
- **THEN** the bars animate in from the start edge over about 460ms

### Requirement: Questions section in the service dialog
The "Questions for clients" section SHALL sit between the estimate and the Active row, captioned
"Asked on the details step". Each question SHALL be a compact card: label input, type select
(Short answer, Paragraph, Dropdown, Checkbox), Required switch, named Move up / Move down / Remove
icon buttons, and an "Options, one per line" textarea for Dropdown only.

#### Scenario: Add question
- **WHEN** the owner clicks Add question
- **THEN** an empty Short answer card is added and its label is focused

#### Scenario: Add a dropdown question
- **WHEN** the owner clicks Add question, types "Car size", picks Dropdown and enters three lines
- **THEN** an options textarea is shown and saving stores a Dropdown with those three options

#### Scenario: Reorder with the keyboard
- **WHEN** the owner focuses Move down on the first question and presses Enter
- **THEN** it becomes the second question and focus stays on its Move down button

#### Scenario: Local validation
- **WHEN** the owner saves with a question whose label is empty, or a Dropdown with no options
- **THEN** the field shows an error, the dialog stays open and nothing is sent

#### Scenario: Save error keeps questions
- **WHEN** the server refuses the save
- **THEN** the alert shows its message and every question card keeps its values

#### Scenario: Narrow dialog
- **WHEN** the dialog is open at 390 px wide
- **THEN** the label input and the type select stack, and no card overflows horizontally

#### Scenario: Reduced motion
- **WHEN** the reduced-motion preference is set and a question is added, moved or removed
- **THEN** the change happens without animation

### Requirement: Client preview shows questions
The Client preview dialog SHALL show the service's questions as the visitor will see them on the
details step.

#### Scenario: Preview
- **WHEN** the owner opens Client preview for a service with questions
- **THEN** the preview lists each question label, marking optional ones "(optional)"
