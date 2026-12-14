## ADDED Requirements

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

## MODIFIED Requirements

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

## REMOVED Requirements

### Requirement: Shared input styling applies inside the customer form's Shadow DOM
**Reason**: The customer form no longer uses the admin `.sb-input` class; it has its own styles
(including the Tailwind property defaults a shadow root needs) in `ui/src/frontend`.
**Migration**: None; the controls render with borders, padding and font from the form's own
styles.
