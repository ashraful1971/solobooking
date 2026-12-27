# customer-booking-form Specification

## Purpose
Defines the observable presentation and usability contract for the public customer-facing
booking form rendered by the `[solo-booking]` shortcode, covering what a customer sees after a
successful booking.

## Requirements

### Requirement: Every successful booking ends on a confirmation screen
Regardless of payment method (cash, free, or card), a booking SHALL end on the confirmation screen
only after the server reports it `approved`: cash and free bookings from the book response
`status`, card bookings by re-reading `GET manage/{token}` after Stripe confirms (every 1.5 s, at
most 8 times). Other outcomes SHALL show a processing or failure screen, never success.

#### Scenario: Cash or free booking confirmation
- **WHEN** a customer completes a booking with cash as the payment method, or with no payment required, and the response `status` is `approved`
- **THEN** the confirmation screen with heading "You're booked!" replaces the form and no manage request is needed

#### Scenario: Card booking confirmation
- **WHEN** Stripe confirms the payment and the second `GET manage/{token}` reports `approved`
- **THEN** the same confirmation screen shown for cash/free bookings replaces the payment step, with no extra toast, and no further status request is made

#### Scenario: Webhook not yet processed
- **WHEN** all 8 status reads report `pending`
- **THEN** the "Payment received" screen is shown with the booking summary and no "Add to calendar" button

#### Scenario: Booking expired before confirmation
- **WHEN** a status read reports `expired`
- **THEN** "We couldn't confirm your booking" is shown with the business email and no success copy

#### Scenario: Allowed redirect
- **WHEN** `redirect_url` is set to a page on the same site and a cash booking succeeds
- **THEN** the browser navigates to that URL instead of showing the confirmation

#### Scenario: Processing payment never redirects
- **WHEN** `redirect_url` is set and the card booking is still `pending` after 8 reads
- **THEN** the "Payment received" screen stays on the page

### Requirement: The confirmation screen shows what was booked
The confirmation screen SHALL show "You're booked!", the configured success message, the service
with duration and price, the booked date and time (both zones when they differ), the payment line,
and the actions "Add to calendar" (an `.ics` file from the server's UTC instants), "Book another"
and "Manage booking" (the manage view in place, with "Back to confirmation").

#### Scenario: Confirmation includes date and time
- **WHEN** the confirmation screen is shown after any successful booking
- **THEN** it displays the service name, the booked date, and the booked time

#### Scenario: Calendar file uses UTC instants
- **WHEN** the customer activates "Add to calendar" for a booking with `start_utc` `2026-12-16T16:45:00Z`
- **THEN** a file named `appointment.ics` downloads containing `BEGIN:VEVENT`, `DTSTART:20261216T164500Z` and a `DTEND` equal to `end_utc`, with CRLF line endings

#### Scenario: Payment line for a card deposit
- **WHEN** a 12000-cent service with a 3000-cent deposit was paid by card
- **THEN** the screen reads "$30.00 paid · $90.00 left" (in the site's currency format)

#### Scenario: Manage from confirmation
- **WHEN** the customer activates "Manage booking" and then "Back to confirmation"
- **THEN** the manage view shows the booking with cancel eligibility from the server, and returning shows the same confirmation again

### Requirement: Shared design tokens resolve inside the customer form's Shadow DOM
Every custom property used by the visitor stylesheet SHALL be declared inside the shadow root (on
the form container or a design class) and SHALL NOT depend on properties declared outside it.
Values shared with the admin design system (font family names, motion durations and easings, focus
outline width) SHALL equal those in `ui/src/design-system/tokens.css`.

#### Scenario: Token-based color renders correctly
- **WHEN** the Coast form renders its muted text
- **THEN** the computed colour is the Coast `--soft` value `rgb(100, 112, 105)`

#### Scenario: Outer custom properties are ignored
- **WHEN** the page adds `#solo-booking { --soft: red; --accent: red; --sb-color-text: red }`
- **THEN** no computed colour inside the form changes

#### Scenario: Shared values stay in sync
- **WHEN** the Jest token parity test parses the visitor tokens and the shared token file
- **THEN** font family names, motion durations/easings and focus outline width are equal

### Requirement: The booking form is usable on a mobile viewport
The booking form SHALL adapt to the width of its embed (container queries), not the viewport. At
container widths down to 320px no horizontal page scrolling SHALL occur, every control SHALL be
fully visible, inputs SHALL use a 16px font, slot buttons SHALL be at least 44px high at ≤480px and
the primary button at least 44px high.

#### Scenario: Opening the form on a phone-width viewport
- **WHEN** the booking form is rendered in a browser viewport 390px wide in each design
- **THEN** `document.documentElement.scrollWidth` does not exceed the viewport width and every control's box lies within 0–390px

#### Scenario: Date/time picker on a phone-width viewport
- **WHEN** a customer picks a date and time on a 390px-wide viewport
- **THEN** the dates and times are stacked in one column, the times use 3 columns, and the selected step is scrolled into view

#### Scenario: Narrow column on a wide screen
- **WHEN** the form is embedded in a 600px-wide article column on a 1920px viewport
- **THEN** it uses the ≤630px layout (Coast banner, single-column fields), proving the layout follows the embed width

#### Scenario: 320px container
- **WHEN** the container is 320px wide
- **THEN** step numbers and service arrows are hidden, times use 2 columns and nothing overflows

### Requirement: The booking form scales cleanly to desktop widths
The form SHALL be centred with a design-specific maximum width: Coast 950px (two columns, intro
panel 36%), Bloom 805px (620px on details and card steps), Tempo 650px; the confirmation and manage
views 500px (Tempo 490px).

#### Scenario: Opening the form on a desktop-width viewport
- **WHEN** the Coast form renders in a 1366px-wide page column
- **THEN** its frame is 950px wide, centred, with the intro panel on the left

#### Scenario: Bloom details step narrows
- **WHEN** a Bloom visitor reaches "Your details"
- **THEN** the frame is at most 620px wide

### Requirement: The form is told which payment methods are offered
The page SHALL expose `soloBooking.accept_cash` and `soloBooking.accept_card` as booleans.
`accept_cash` is true unless the owner disabled cash; `accept_card` is true only when both
Stripe keys are configured.

#### Scenario: Defaults
- **WHEN** no payment options have been saved
- **THEN** `accept_cash` is true and `accept_card` is false

#### Scenario: Card only
- **WHEN** cash is disabled and both Stripe keys are set
- **THEN** `accept_cash` is false and `accept_card` is true

### Requirement: Only accepted payment methods are offered
The details step SHALL offer only accepted payment methods, and only when an amount is due. Two
methods SHALL be a "Payment" radio group ("Pay in person", "Pay by card"), first preselected; one
method SHALL be preselected without a chooser; nothing due SHALL show no payment section. A live
bill line SHALL state what is paid now and at the appointment. Stripe SHALL NOT load unless card is
accepted and a publishable key exists.

#### Scenario: No Stripe key
- **WHEN** the site has no publishable key
- **THEN** only cash is available, no Stripe script loads and no Stripe error is logged

#### Scenario: Cash wording
- **WHEN** a 12000-cent service is booked with cash
- **THEN** the bill line reads "$120.00 at your appointment" and the button reads "Confirm booking"

#### Scenario: Card and cash accepted
- **WHEN** both methods are accepted and the service requires payment
- **THEN** a radio group offers both, operable with arrow keys, and choosing card for a 12000-cent service with a 3000-cent deposit changes the bill line to "$30.00 now · $90.00 at your appointment" and the button to "Continue to payment"

#### Scenario: Free service
- **WHEN** the chosen service has price 0
- **THEN** no payment fieldset exists, the bill line reads "No payment needed" and the button reads "Confirm booking"

### Requirement: The form is accessible
Every control SHALL have an associated label and a visible focus ring; each step change SHALL move
focus to the step heading; a failed submit SHALL mark invalid fields `aria-invalid` with a
described error and focus the first one; progress, selection and notices SHALL be exposed with
`aria-current`, `aria-pressed` and live regions.

#### Scenario: Keyboard-only booking
- **WHEN** a customer completes a booking in each design using only Tab, Shift+Tab, Enter, Space and arrow keys
- **THEN** every step is reachable and operable and the confirmation heading receives focus

#### Scenario: Accessible names for dates and times
- **WHEN** a screen reader lists the time step's buttons
- **THEN** date cells read "{full date}, {n} available" or "unavailable", time buttons read "{full date}, {time}", and the current progress step has `aria-current="step"`

#### Scenario: Invalid details
- **WHEN** the customer submits the details step with name, email and phone empty
- **THEN** exactly three inputs have `aria-invalid="true"`, the errors read "Enter your name.", "Enter your email." and "Enter your phone number.", and the name input has focus

#### Scenario: Axe scan
- **WHEN** axe-core scans the services, time, details and confirmation steps of each design
- **THEN** it reports no serious or critical violations

### Requirement: Text, dates and money follow the site locale
No user-facing string SHALL be hardcoded English. Dates, weekday and month names and times SHALL be
formatted with `Intl` in the document language; money with `Intl.NumberFormat` and the configured
currency; plurals with `_n`.

#### Scenario: German page
- **WHEN** the page language is `de-DE`
- **THEN** times default to 24-hour, weekday headers and the month title are German, and prices use the German number format

### Requirement: Times respect the timezone mode
Times SHALL show in a display zone that starts as the business zone (`business` mode) or the
customer's zone (`customer` mode) and can be changed with a "Display time zone" picker. Times SHALL
be grouped by their date in the display zone; the submitted `date` and `start_time` SHALL stay
business-local. When the display and business wall times differ, both SHALL be shown.

#### Scenario: Customer in Berlin, business in New York, business mode
- **WHEN** the customer selects 9:45 AM New York time
- **THEN** the summary shows "9:45 AM – 10:45 AM" as "New York time", and after switching the display zone to Berlin it shows 3:45 PM Berlin time plus "9:45 AM in New York"

#### Scenario: Zone change moves the calendar day
- **WHEN** the business is in `America/New_York`, a slot is at 21:00 on the 16th, and the visitor picks `Asia/Tokyo`
- **THEN** that time appears under the 17th and booking it submits `date` 2026-12-16 with the original `start_time`

#### Scenario: Picker options
- **WHEN** the browser zone is `Europe/Berlin` and the business zone is `America/New_York`
- **THEN** the picker lists New York ("Business time") and Berlin ("Your time") exactly once, followed by the remaining short-list zones, and its closed state reads "New York (GMT-5)" in December

### Requirement: Card payment can always be completed
Card payment SHALL be an inline step that cannot be dismissed or left back to the details step.
It SHALL show the service total, the amount due at the appointment when above zero and the amount
due now, then the Stripe Payment Element and a "Pay {amount}" button. A Stripe error SHALL keep the
step, announce Stripe's message in an alert and relabel the button "Retry {amount}". The Stripe
`return_url` SHALL be the configured redirect URL or, when empty, the current page.

#### Scenario: Redirect URL empty
- **WHEN** no redirect URL is configured
- **THEN** `return_url` is the current page URL

#### Scenario: Declined card
- **WHEN** Stripe rejects the card
- **THEN** the card step remains, the decline message is announced, the button reads "Retry {amount}" and no back link to "Your details" exists

### Requirement: Customers can view and cancel their booking from a link
When the URL has `sb_manage`, or "Manage booking" is chosen after booking, the form SHALL show the
booking in the site's design ("Your appointment", service, date and time, payment line) and, only
when the server says `can_cancel`, a "Cancel booking" action with a confirmation. An unknown token
SHALL show a not-found state. Eligibility SHALL never be computed on the client.

#### Scenario: Cancel within the allowed window
- **WHEN** the customer confirms cancelling
- **THEN** after "Cancel this booking?" → "Yes, cancel booking" the cancel endpoint is called once, the heading reads "Booking cancelled" and receives focus, and "Book another session" is offered

#### Scenario: Keep booking
- **WHEN** the customer chooses "Cancel booking" and then "Keep booking"
- **THEN** no cancel request is sent and the appointment view returns

#### Scenario: Cancelling is closed
- **WHEN** `can_cancel` is false for a live booking
- **THEN** no cancel button shows; the cut-off and "Contact {email} for help with your booking." are shown instead

#### Scenario: Server refuses late cancel
- **WHEN** the cancel request returns 422
- **THEN** the server message is announced, the booking stays shown and its eligibility is re-read

### Requirement: A taken slot is recovered from
On a 409 from booking, the form SHALL return to the date & time step, clear the chosen time, keep
the date when it still has times, refetch the service's availability, keep every contact field and
the payment choice, and show "That time was just booked. Choose another time. Your details are
saved here." On 422 it SHALL refetch availability and show the server message on the details step.

#### Scenario: Slot taken meanwhile
- **WHEN** another booking takes the chosen slot before submit
- **THEN** the time step shows the notice, the taken time is no longer listed, and after picking another time the name, email, phone and message fields still hold what was typed

### Requirement: Unbookable paid services are explained up front
When the chosen service requires payment and no payment method is available, the date & time step
SHALL show "Online booking is unavailable" with "Contact {first name} to arrange a time." (or the
business name when no owner name is set), the business email as a `mailto:` link and, when there
are other services, an "Other services" action; no schedule, details or submit controls SHALL
exist.

#### Scenario: Cash off and no Stripe
- **WHEN** a customer chooses a service with a payable amount above zero
- **THEN** "Online booking is unavailable" appears with the business email and no submit button exists

### Requirement: Calendar follows the site week start
The month grid SHALL begin each week on the day set in WordPress `start_of_week`, with weekday
names from `Intl`.

#### Scenario: Monday week start
- **WHEN** `start_of_week` is 1 and the locale is `en-US`
- **THEN** the weekday header reads Mon through Sun

### Requirement: Long service names fit on small screens
Service names and descriptions SHALL wrap inside their card (`overflow-wrap: anywhere`) and SHALL
never be truncated or push the card wider than its container.

#### Scenario: 390px viewport
- **WHEN** a service name of 80 characters without spaces is shown in a 390px viewport
- **THEN** the full name is readable on multiple lines and the card's right edge is within the viewport

### Requirement: Booking form block
The plugin SHALL register a dynamic block `solo-booking/booking-form` whose front-end output is identical to the `[solo-booking]` shortcode output for the same design, and whose editor view is a static preview that makes no public booking API calls. The block SHALL have one optional string attribute `design`; absent, empty or unknown values use the site's `form_design` setting.

#### Scenario: Block renders the form
- **WHEN** a published page contains the `solo-booking/booking-form` block and a visitor opens it
- **THEN** the page contains the booking form mount point and the front-end script is enqueued, as with the shortcode

#### Scenario: Block saved before the attribute existed
- **WHEN** a page whose content is `<!-- wp:solo-booking/booking-form /-->` is rendered
- **THEN** the mount point carries the site's `form_design` value and `has_block()` / booking-page detection still find the block

#### Scenario: Block with a design override
- **WHEN** a page contains `<!-- wp:solo-booking/booking-form {"design":"tempo"} /-->` and the site design is `coast`
- **THEN** the rendered mount point has `data-design="tempo"` and `soloBooking.design` is `tempo`

#### Scenario: Invalid design attribute
- **WHEN** the block content carries `{"design":"neon"}` or `{"design":42}`
- **THEN** the form renders with the site's `form_design` value and no PHP notice is raised

#### Scenario: Placeholder in the editor
- **WHEN** the owner inserts the block in the block editor
- **THEN** the editor shows a labelled preview card for the booking form, the design name, and an "Open settings" link, and no request is made to `solo-booking/v1` public endpoints

#### Scenario: Choosing a design in the inspector
- **WHEN** the owner selects the block, opens the inspector and picks "Bloom"
- **THEN** the preview card names "Bloom" and shows the Bloom thumbnail, and the block's saved comment contains `"design":"bloom"`

#### Scenario: Returning to the site setting
- **WHEN** the owner picks "Use site setting" after choosing a design
- **THEN** the `design` attribute is removed so the saved comment is `<!-- wp:solo-booking/booking-form /-->` and the preview names the site setting's design with the note "Site setting"

#### Scenario: Keyboard and labels
- **WHEN** the owner tabs through the inspector panel
- **THEN** the design control is a labelled group reachable by keyboard, arrow keys change the selection and the preview card's design name is announced through an `aria-live="polite"` region

#### Scenario: Narrow editor canvas
- **WHEN** the block is previewed in a 390px wide editor canvas
- **THEN** the thumbnail stacks above the text and nothing overflows horizontally

#### Scenario: Reduced motion
- **WHEN** the owner's OS requests reduced motion
- **THEN** the preview card has no transition or animation

### Requirement: Booking page detection includes the block
The booking page lookup SHALL treat a published page that contains the block the same as one that contains the shortcode, and the publish action (`POST /setup/booking_page`) SHALL reuse such a page or create a new booking page using the block, reporting which happened with `created`.

#### Scenario: Existing block page is found
- **WHEN** no booking page is recorded and a published page contains the block
- **THEN** that page is recorded and returned as the booking page

#### Scenario: Setup creates a block page
- **WHEN** the owner confirms publishing the booking page and none exists
- **THEN** a published page is created whose content is the booking form block and the response has `created: true`

#### Scenario: Publish reuses a page
- **WHEN** the owner confirms publishing and a published page already holds the block or shortcode
- **THEN** no page is created and the response has `created: false`

### Requirement: Visitor form styling is independent of the admin stylesheet
The customer booking form SHALL be styled only by its own stylesheet (`build/frontend.css`, linked
inside the shadow root with a versioned URL) and SHALL NOT load the admin app stylesheet, Tailwind
or any admin-only class rule. The plugin font stylesheet SHALL be loaded in the document so
`SoloInter` and `SoloCardo` are usable inside the shadow root. Visual regression baselines for the
form SHALL be the three V8 designs captured after this change.

#### Scenario: Admin stylesheet not loaded
- **WHEN** a page with the booking form loads
- **THEN** the admin app stylesheet is not requested and the shadow root's stylesheet contains no Tailwind preflight or utility rules

#### Scenario: Appearance unchanged by the admin redesign
- **WHEN** the admin design system changes and the booking form is captured at 1366×768 and 390×844
- **THEN** it matches its visitor baselines within 1% of pixels (the admin stylesheet never reaches the form)

#### Scenario: Plugin fonts available to the form
- **WHEN** a page with the booking form loads and fonts are ready
- **THEN** `document.fonts.check('14px SoloInter')` and `document.fonts.check('48px SoloCardo')` are true and the Coast intro heading's computed `font-family` starts with `SoloCardo`

#### Scenario: Regression baselines per design
- **WHEN** `npm run visual:regress` runs
- **THEN** the Coast, Bloom and Tempo service steps at 1366×768 and 390×844 match their baselines within 1% of pixels

### Requirement: Booking form design is resolved on the server
The booking form configuration (block and shortcode alike) SHALL include `design`, the effective
form design: for a user with `manage_options`, a valid `sb_design_preview` query value; otherwise
the stored `form_design` when valid; otherwise `coast`. The preview parameter SHALL never change
the stored option and SHALL be ignored for visitors.

#### Scenario: Default
- **WHEN** no `form_design` option is stored
- **THEN** the localized config has `design` 'coast'

#### Scenario: Saved design
- **WHEN** `form_design` is 'bloom'
- **THEN** the localized config has `design` 'bloom'

#### Scenario: Invalid stored value
- **WHEN** the stored `form_design` is 'neon'
- **THEN** the localized config has `design` 'coast'

#### Scenario: Owner preview
- **WHEN** an administrator opens the booking page with `?sb_design_preview=tempo` while `form_design` is 'bloom'
- **THEN** the config has `design` 'tempo' and the stored option is still 'bloom'

#### Scenario: Visitor cannot override
- **WHEN** a logged-out visitor opens the booking page with `?sb_design_preview=tempo` while `form_design` is 'bloom'
- **THEN** the config has `design` 'bloom'

### Requirement: Block inspector design control
The block inspector SHALL offer a "Design" control with the options "Use site setting (<name>)", Coast, Bloom and Tempo, and the editor preview SHALL name and depict the design that will be used on the page.

#### Scenario: Control options
- **WHEN** the owner selects the block with a site design of `coast`
- **THEN** the inspector lists "Use site setting (Coast)", "Coast", "Bloom" and "Tempo" with the first selected

### Requirement: Shortcode design attribute
The `[solo-booking]` shortcode SHALL accept an optional `design` attribute validated against the same whitelist as the block (`coast`, `bloom`, `tempo`, case-insensitive, trimmed). A missing, empty or unknown value SHALL fall back to the site's `form_design` setting and SHALL NOT produce an error or visible warning.

#### Scenario: Valid override
- **WHEN** a page contains `[solo-booking design="bloom"]` and the site design is `coast`
- **THEN** the mount point has `data-design="bloom"` and `soloBooking.design` is `bloom`

#### Scenario: Mixed case and whitespace
- **WHEN** the shortcode is `[solo-booking design=" Tempo "]`
- **THEN** the effective design is `tempo`

#### Scenario: Unknown value
- **WHEN** the shortcode is `[solo-booking design="neon"]`
- **THEN** the effective design is the site's `form_design` value

#### Scenario: No attribute
- **WHEN** the shortcode is `[solo-booking]`
- **THEN** the output equals the output of the block without a `design` attribute

### Requirement: Effective design reaches the visitor form through one config seam
The effective design SHALL be resolved only on the server, once per render, with the precedence embed override, then site `form_design`, then `coast`, and SHALL be handed to the front end as `soloBooking.design` and mirrored as `data-design` on the `#solo-booking` mount element. The visitor form SHALL render exactly that design and SHALL NOT offer any design selector to visitors.

#### Scenario: Precedence
- **WHEN** the site design is `bloom` and an embed passes `design="tempo"`
- **THEN** the effective design is `tempo`; and with no override it is `bloom`; and with a corrupt stored site value and no override it is `coast`

#### Scenario: No visitor control
- **WHEN** a visitor opens a page embedding the form with any design
- **THEN** no control for changing the design exists in the form or in the page URL handling (a `?design=` query parameter has no effect)

#### Scenario: Both embed methods agree
- **WHEN** a block with `design` `bloom` and a shortcode with `design="bloom"` render
- **THEN** their output is byte-identical

### Requirement: Embed instructions come from one source
Every place that tells the owner how to embed the form (the dashboard embed dialog, the block editor preview, Settings → Booking form) SHALL take the block name (`solo-booking/booking-form`), the block title ("Booking form"), the shortcode text and the "one method per page" guidance from one shared module, so the strings and the copied shortcode are identical everywhere. The copied shortcode for a non-default design SHALL include the `design` attribute only when the owner chose one.

#### Scenario: Shortcode copy
- **WHEN** the owner copies the shortcode from the embed dialog with no design chosen
- **THEN** the clipboard holds exactly `[solo-booking]`

#### Scenario: Shortcode copy with a design
- **WHEN** the owner picks Bloom in the embed dialog's optional design choice and copies the shortcode
- **THEN** the clipboard holds exactly `[solo-booking design="bloom"]`

#### Scenario: Block name consistency
- **WHEN** the embed dialog tells the owner which block to insert
- **THEN** the name it shows equals the title the block inserter lists ("Booking form") and the registered block name is `solo-booking/booking-form`

### Requirement: Three designs share one booking flow
The form SHALL render the design handed over by the server (`data-design` on the mount, else
`soloBooking.design`, else `coast`; values outside `coast|bloom|tempo` fall back to `coast`). The
designs SHALL differ only in layout and presentation; service selection, availability, validation,
submission, payment, reconciliation and manage behaviour SHALL be the same code. Visitors SHALL NOT
be offered a design selector and URL parameters SHALL NOT change the design.

#### Scenario: Site design applied
- **WHEN** the mount has `data-design="bloom"`
- **THEN** the form renders the Bloom layout and `?design=tempo` in the page URL has no effect

#### Scenario: Unknown design
- **WHEN** the config carries `design` `neon`
- **THEN** the Coast layout renders

#### Scenario: Same journey in every design
- **WHEN** the e2e journey (choose service, change zone and 24h, pick a time, submit empty, fill details, go back to time and return, book with cash) runs for Coast, Bloom and Tempo
- **THEN** it passes unchanged in all three and creates one approved booking each

### Requirement: Coast layout
Coast SHALL show an intro panel (brand, "Book with {owner first name}" or "Book an appointment",
bio before a service is chosen, live summary with edit buttons, coastal artwork) beside the step
content, with a three-step progress when there is more than one service. At container widths
≤810px the panel SHALL become a compact banner and the summary SHALL move above the step content.

#### Scenario: Desktop intro
- **WHEN** Coast renders at 1366px with owner name "Maya Bennett" and a bio
- **THEN** the panel shows "Book with Maya" and the bio, and the progress marks "Service" as current

#### Scenario: Compact banner
- **WHEN** the container is 700px wide and a service is chosen
- **THEN** the banner shows the heading without the bio and a summary with the service appears above the date & time step

#### Scenario: Completed steps are navigable
- **WHEN** the visitor is on "Your details"
- **THEN** "Service" and "Date & time" in the progress are buttons that return to those steps without clearing contact fields

### Requirement: Bloom layout
Bloom SHALL show a centred header (brand mark and business name), the heading "Book a session", the
line "With {owner name}" and the services as pastel tiles with a botanical mark, name, description,
duration and price in two columns; at container widths ≤630px the tiles SHALL become a single list.
The time step SHALL offer a "Services" back action when there is more than one service.

#### Scenario: Tiles become a list
- **WHEN** Bloom renders in a 390px viewport
- **THEN** each service tile spans the full width and tiles are stacked in one column

### Requirement: Tempo layout
Tempo SHALL open on the first active service's date & time step with a header showing the brand
mark, business name and owner name, a service bar with the service name, duration and price that
stays visible on the time step, a "Change" button (when there is more than one service) that opens
the full service menu, and a seven-day week strip instead of the month grid.

#### Scenario: Opens on the first service
- **WHEN** Tempo loads with four active services
- **THEN** the first step shown is "Book a time" for the first service, with its name, duration and price visible

#### Scenario: Change service
- **WHEN** the visitor activates "Change" and picks another service
- **THEN** the week strip reloads for that service and any chosen time is cleared while contact fields are kept

### Requirement: Service cards
Each active service SHALL be a button showing a decorative mark, its name, its description when
present, its duration and its price ("Free" when 0). The mark's shape and colour SHALL be chosen by
the stable service ID (four variants cycling), never by name or position, and SHALL be hidden from
assistive technology.

#### Scenario: Stable marks
- **WHEN** services with IDs 1, 2, 5 render
- **THEN** IDs 1 and 5 use the same mark variant and ID 2 a different one, regardless of their order

#### Scenario: Free service label
- **WHEN** a service price is 0
- **THEN** its card shows "Free" instead of an amount

### Requirement: Single service is chosen automatically
When exactly one active service exists, the form SHALL open on its date & time step, hide the
progress and SHALL NOT offer any action that returns to a service menu.

#### Scenario: One service
- **WHEN** only one active service exists
- **THEN** the time step shows first and no "Change service", "Other services" or "Service" progress button exists

### Requirement: Dates and times come from one set of slot records
The month grid, week strip, time list and next-day suggestion SHALL read one availability model
built from `GET bookings/slots` months within business-today plus `max_advance` days. Months SHALL
load in order until a date with times is found, and that date SHALL be preselected. Earlier/Later
SHALL jump to the previous/next period with an available date and be disabled when none exists.

#### Scenario: First available date
- **WHEN** the current month has no times and next month does
- **THEN** two slot requests are made and the first available date of next month is selected

#### Scenario: Day periods
- **WHEN** the selected date has 12 times
- **THEN** they are grouped under "Morning", "Afternoon" and "Evening" by display-zone hour

#### Scenario: Next-day suggestion
- **WHEN** the selected date has two times and the next available date has six
- **THEN** below the two times the next date's first four times and a "View all" button are shown

#### Scenario: No times
- **WHEN** no month in the bookable window has times
- **THEN** "No times available" with "Contact {first name} to arrange a time." and the business email is shown instead of the schedule

#### Scenario: Slot load error
- **WHEN** the slot request fails
- **THEN** the time step shows "Couldn't load times" with a "Try again" button that refetches only that month

### Requirement: 12-hour and 24-hour display
The time step SHALL offer a `12h | 24h` toggle (`aria-pressed`) that changes how times are shown
everywhere in the form for the session; the default SHALL follow the locale's hour cycle.

#### Scenario: Switch to 24h
- **WHEN** an `en-US` visitor activates "24h"
- **THEN** times such as "4:00 PM" display as "16:00" in the list and in the summary

### Requirement: Details step
The details step SHALL ask for "Full name", "Email" and "Phone" (required; `autocomplete` `name`,
`email`, `tel`; maximum 150, 254, 30 characters) and "Message (optional)" (maximum 1200), followed
by the chosen service's questions in the owner's order. It SHALL clear a field's error as soon as it
is edited, and keep every value when the visitor goes back to change the service or time.

#### Scenario: Back and forth keeps the draft
- **WHEN** the visitor fills all fields and questions, goes back to "Date & time" and picks another time
- **THEN** all fields and answers still hold their values

#### Scenario: Invalid email on blur
- **WHEN** the visitor types "sam@" and leaves the email field
- **THEN** "Enter a valid email." is shown for that field

#### Scenario: The message reaches the owner
- **WHEN** the visitor writes "Gate code 4512" in Message and books
- **THEN** the owner's booking details show "Gate code 4512"

### Requirement: Submissions cannot be duplicated
While a booking request or a card payment is in flight, the submit or pay button SHALL be disabled
with `aria-busy="true"` and a progress label, and any further activation SHALL NOT send another
request.

#### Scenario: Double click
- **WHEN** the visitor double-clicks "Confirm booking"
- **THEN** exactly one `POST bookings/book` request is sent

### Requirement: Loading, load error and no services
While services load the form SHALL show a skeleton with the status text "Loading services…". If
the services request fails it SHALL show "Couldn't load services", "Check your connection and try
again." and a "Try again" button that refetches. With no active services it SHALL show "No services
available" and "Contact {email} to arrange a booking."

#### Scenario: Retry after failure
- **WHEN** the first services request fails and the second succeeds
- **THEN** after "Try again" the service menu (or first service's time step) is shown

#### Scenario: No services
- **WHEN** no service is active
- **THEN** "No services available" and the business email are shown and no step controls exist

### Requirement: The form is never affected by theme styles
The form SHALL render in a closed shadow root whose container resets inherited properties
(`all: initial`), uses px units only, follows its own width with container queries and is revealed
only once its stylesheet has loaded (or failed, or after 3 s). No page CSS SHALL change any computed
style or box inside the form; the page's text direction SHALL still apply.

#### Scenario: Hostile theme
- **WHEN** each design's service, time and details steps are measured on a plain page and again after injecting `html{font-size:10px}`, ancestor `font`, `letter-spacing`, `text-transform`, `text-align`, `line-height`, `color` and `word-spacing`, `*{box-sizing:content-box;line-height:3}` and `button,input,select,textarea,h1,h2,p{…!important}` rules, at 1366px and 390px
- **THEN** for the container, step heading, first service card and its name, first date, first time, each input and the primary button, `font-family`, `font-size`, `font-weight`, `line-height`, `letter-spacing`, `text-transform`, `text-align`, `color`, `background-color`, `padding`, `border`, `box-sizing` and the bounding box width/height are identical

#### Scenario: No flash of unstyled content
- **WHEN** the page loads with the stylesheet delayed by 1 s
- **THEN** the form container is hidden until the stylesheet loads and is then shown styled

#### Scenario: Right-to-left page
- **WHEN** the page has `dir="rtl"`
- **THEN** the form lays out right to left (Coast intro panel on the right, back arrows pointing right) with no overflow

### Requirement: Step transitions respect reduced motion
Step changes SHALL animate the new step in (260 ms fade/rise), the success check SHALL stamp in,
skeletons SHALL pulse and spinners rotate — only when the visitor has not requested reduced
motion. With `prefers-reduced-motion: reduce` no animation or transition SHALL run and scrolling
SHALL be instant.

#### Scenario: Reduced motion
- **WHEN** the browser emulates `prefers-reduced-motion: reduce` and the visitor moves from services to time
- **THEN** the step view has `animation-name: none` and buttons have no transition

#### Scenario: Normal motion
- **WHEN** motion is not reduced
- **THEN** the step view's computed `animation-name` is `arrive`

### Requirement: Service questions on the details step
Each question SHALL render with the design's existing field style: Short answer as a text input
(maximum 255), Paragraph as a textarea (maximum 2000), Dropdown as a native select with an empty
"Choose…" first option, Checkbox as a full-width labelled checkbox. Optional questions SHALL carry
the "(optional)" suffix. Answers SHALL be sent only for the chosen service's questions.

#### Scenario: Changing service
- **WHEN** the visitor answers a question, goes back and picks another service
- **THEN** only the new service's questions are shown and only its answers are sent

#### Scenario: All three designs
- **WHEN** the form is rendered as Coast, Bloom and Tempo for a service with all four question types
- **THEN** each question uses that design's field look and the step has no layout overflow

#### Scenario: Phone viewport
- **WHEN** the details step is shown at 390 px wide
- **THEN** every question is full width and the checkbox label wraps without overlapping the box

#### Scenario: Keyboard and screen reader
- **WHEN** the visitor tabs through the details step
- **THEN** each question is reachable in order, is labelled by its question text, and the checkbox toggles with Space

### Requirement: Question answers are validated before submit
On submit, a missing required answer SHALL show "This field is required." under that question, mark
it `aria-invalid` with `aria-describedby`, and move focus to the first invalid field.

#### Scenario: Required question blocks submit
- **WHEN** the visitor submits without answering a required Dropdown
- **THEN** the error shows under it, focus moves to it and no request is sent

#### Scenario: Server rejects an answer
- **WHEN** the server returns an error for `answers.<id>`
- **THEN** that message is shown under the question and the other values are kept

#### Scenario: No questions
- **WHEN** the chosen service has no questions
- **THEN** the details step looks exactly as before
