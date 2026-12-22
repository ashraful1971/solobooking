# customer-booking-form Specification

## Purpose
Defines the observable presentation and usability contract for the public customer-facing
booking form rendered by the `[solo-booking]` shortcode, covering what a customer sees after a
successful booking.

## Requirements

### Requirement: Every successful booking ends on a confirmation screen
Regardless of payment method (cash, free, or card), a successfully completed booking SHALL
result in the customer seeing a confirmation screen, not the original booking form.

#### Scenario: Cash or free booking confirmation
- **WHEN** a customer completes a booking with cash as the payment method, or with no payment
  required
- **THEN** the customer sees a confirmation screen and no longer sees the original booking form

#### Scenario: Card booking confirmation
- **WHEN** a customer completes a booking by successfully submitting a card payment
- **THEN** the customer sees the same confirmation screen shown for cash/free bookings, and no
  longer sees the original booking form or the payment step, and no extra toast

### Requirement: The confirmation screen shows what was booked
The confirmation screen SHALL show, at minimum, the service name and the booked date and time.

#### Scenario: Confirmation includes date and time
- **WHEN** the confirmation screen is shown after any successful booking
- **THEN** it displays the service name, the booked date, and the booked time

### Requirement: Shared design tokens resolve inside the customer form's Shadow DOM
Any `--sb-*` design token from the shared design-system token file referenced by styles inside the
customer-facing booking form SHALL resolve to its intended value, not an unset/initial value, when
the form is rendered inside a Shadow DOM.

#### Scenario: Token-based color renders correctly
- **WHEN** a component inside the customer form uses a `--sb-*` token (for example, the muted text
  colour)
- **THEN** the rendered color matches the token's value in the shared token file, the same value
  the admin app resolves for that token

### Requirement: The booking form is usable on a mobile viewport
The booking form SHALL render as a usable, readable, full-width layout on viewport widths
typical of a mobile phone (down to 320px wide), with no horizontal scrolling of the page and no
element rendered narrower than it needs to be to show its content.

#### Scenario: Opening the form on a phone-width viewport
- **WHEN** the booking form is rendered in a browser viewport 390px wide
- **THEN** the form occupies the available width of its container
- **AND** every field, button, and label is fully visible without horizontal scrolling

#### Scenario: Date/time picker on a phone-width viewport
- **WHEN** a customer picks a date and time on a 390px-wide viewport
- **THEN** the calendar and time list are shown inline within the form, fully visible

### Requirement: The booking form scales cleanly to desktop widths
The booking form SHALL retain a constrained, centered width on wide viewports rather than
stretching edge-to-edge.

#### Scenario: Opening the form on a desktop-width viewport
- **WHEN** the booking form is rendered in a browser viewport 1280px wide
- **THEN** the form is centered with a constrained width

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
The form SHALL offer only payment methods the site accepts. With one method it SHALL be
preselected and no chooser shown; with none, no payment section SHALL be shown. Cash SHALL be
labelled as payment at the appointment. Stripe SHALL NOT be loaded unless card is accepted and
a publishable key exists.

#### Scenario: No Stripe key
- **WHEN** the site has no publishable key
- **THEN** only cash is available, no Stripe script loads and no Stripe error is logged

#### Scenario: Card and cash accepted
- **WHEN** both methods are accepted and the service requires payment
- **THEN** a radio group offers both, operable with arrow keys

### Requirement: The form is accessible
Every control SHALL have an associated label, validation errors SHALL be announced through a
live region with the field marked `aria-invalid`, the selected time slot SHALL remain
focusable, and focus SHALL move to the first invalid field on failed submit and to the
confirmation heading on success.

#### Scenario: Keyboard-only booking
- **WHEN** a customer completes a booking using only the keyboard
- **THEN** every step is reachable and operable and the confirmation heading receives focus

### Requirement: Text, dates and money follow the site locale
No user-facing string SHALL be hardcoded English. Dates and times SHALL be formatted with the
document language; money with `Intl.NumberFormat` and the configured currency.

#### Scenario: German page
- **WHEN** the page language is `de-DE`
- **THEN** times render as 24-hour and dates in German

### Requirement: Times respect the timezone mode
In `business` mode times SHALL show in the business timezone; in `customer` mode in the
customer's timezone. When the customer's zone differs, the selected slot SHALL also show the
equivalent time in the other zone, and the zone in use SHALL be named.

#### Scenario: Customer in Berlin, business in New York, business mode
- **WHEN** the customer selects 9:45 AM New York time
- **THEN** the form states times are in the New York zone and shows 3:45 PM for the customer

### Requirement: Card payment can always be completed
Card payment SHALL be an inline step that cannot be dismissed. On success only the
confirmation screen SHALL appear. The Stripe `return_url` SHALL be the configured redirect URL
or, when empty, the current page.

#### Scenario: Redirect URL empty
- **WHEN** no redirect URL is configured
- **THEN** `return_url` is the current page URL

### Requirement: Customers can view and cancel their booking from a link
When the page URL has `sb_manage`, the form app SHALL render a Manage view instead of the booking
form: service, date and time (primary zone per `timezone_mode`, the other zone shown when the wall
clocks differ) and, when `can_cancel`, a Cancel button that asks for confirmation. An unknown token
SHALL show a friendly not-found state. After cancelling, a result state and a link to book again SHALL show.

#### Scenario: Cancel within the allowed window
- **WHEN** the customer confirms cancelling
- **THEN** the cancel endpoint is called, the heading reports the booking is cancelled and receives focus

#### Scenario: Cancelling is closed
- **WHEN** `can_cancel` is false for a live booking
- **THEN** no cancel button shows; the cut-off and the business contact are shown instead

### Requirement: A taken slot is recovered from
On a 409 from booking, the form SHALL clear the chosen time, refetch the month's slots and show an
inline message asking the customer to pick another time. On 422 it SHALL refetch slots and show the server message.

#### Scenario: Slot taken meanwhile
- **WHEN** another booking takes the chosen slot before submit
- **THEN** the slot disappears from the list and the message "That time is no longer available" is shown

### Requirement: Unbookable paid services are explained up front
When the chosen service requires payment and no payment method is available, the form SHALL show
a notice naming the business contact and SHALL NOT show the schedule, details or submit controls.

#### Scenario: Cash off and no Stripe
- **WHEN** a customer chooses a service with a payable amount above zero
- **THEN** "This service can't be booked online right now." appears with the business contact and no submit button exists

### Requirement: Calendar follows the site week start
The customer calendar SHALL begin each week on the day set in WordPress `start_of_week`.

#### Scenario: Monday week start
- **WHEN** `start_of_week` is 1
- **THEN** the weekday header reads Mon through Sun

### Requirement: Natural timezone note
The timezone note SHALL name the zone once, e.g. "Times are in UTC." or "Times are in Eastern Time (New York)."

#### Scenario: UTC business
- **WHEN** the business timezone is UTC
- **THEN** the note reads "Times are in UTC."

### Requirement: Long service names fit on small screens
The service select SHALL truncate long names and the full name SHALL be shown beneath it.

#### Scenario: 390px viewport
- **WHEN** a service name exceeds the select width
- **THEN** the select text ends with an ellipsis and the full name is readable below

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
The customer booking form SHALL be styled only by its own stylesheet and the shared design tokens;
it SHALL NOT load the admin app stylesheet, and its appearance SHALL NOT change when the admin
design system changes.

#### Scenario: Admin stylesheet not loaded
- **WHEN** a page with the booking form loads
- **THEN** the admin app stylesheet is not requested and no admin-only class rule is present in the shadow root's styles

#### Scenario: Appearance unchanged by the admin redesign
- **WHEN** the booking form is captured at 1366×768 and 390×844 after the admin design-system change
- **THEN** it matches the screenshot baseline taken before that change within 1% of pixels

#### Scenario: Plugin fonts available to the form
- **WHEN** a page with the booking form loads
- **THEN** the plugin font stylesheet is loaded in the document so its font families are usable inside the shadow root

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
