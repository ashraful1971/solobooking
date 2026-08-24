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
  longer sees the original booking form or the payment drawer

### Requirement: The confirmation screen shows what was booked
The confirmation screen SHALL show, at minimum, the service name and the booked date and time.

#### Scenario: Confirmation includes date and time
- **WHEN** the confirmation screen is shown after any successful booking
- **THEN** it displays the service name, the booked date, and the booked time

### Requirement: Shared input styling applies inside the customer form's Shadow DOM
Any form control in the customer-facing booking form using the shared `.sb-input` styling
class SHALL render with that styling applied, since the form is rendered inside a Shadow DOM.

#### Scenario: Service selection dropdown is styled
- **WHEN** the customer form is rendered and a service dropdown using `.sb-input` styling is
  displayed
- **THEN** it renders with the same visual styling (border, padding, font) as other styled
  inputs on the same form, not as an unstyled native browser control

### Requirement: Shared design tokens resolve inside the customer form's Shadow DOM
Any `--sb-*` design token referenced by styles inside the customer-facing booking form SHALL
resolve to its intended value, not an unset/initial value, when the form is rendered inside a
Shadow DOM.

#### Scenario: Token-based color renders correctly
- **WHEN** a component inside the customer form uses a `--sb-*` token (for example, muted label
  text color)
- **THEN** the rendered color matches the token's intended value, consistent with how the same
  token renders in the admin panel

### Requirement: Admin panel styling is unaffected
The admin panel, which renders in the normal light DOM rather than a Shadow DOM, SHALL continue
to render with unchanged visual styling.

#### Scenario: Admin panel visual regression check
- **WHEN** any admin panel screen using `.sb-input` or `--sb-*` tokens is rendered
- **THEN** its appearance is pixel-for-pixel unchanged from before this fix

### Requirement: The booking form is usable on a mobile viewport
The booking form SHALL render as a usable, readable, full-width layout on viewport widths
typical of a mobile phone (down to 320px wide), with no horizontal scrolling of the page and no
element rendered narrower than it needs to be to show its content.

#### Scenario: Opening the form on a phone-width viewport
- **WHEN** the booking form is rendered in a browser viewport 375px wide
- **THEN** the form occupies the available width of its container (not a fixed fraction of a
  desktop layout)
- **AND** every field, button, and label is fully visible without horizontal scrolling

#### Scenario: Date/time picker on a phone-width viewport
- **WHEN** a customer opens the date or time picker popover on a 375px-wide viewport
- **THEN** the popover is fully visible within the viewport, not clipped or overflowing off
  screen

### Requirement: The booking form scales cleanly to desktop widths
The booking form SHALL retain a constrained, centered width on wide viewports rather than
stretching edge-to-edge, consistent with the current desktop presentation.

#### Scenario: Opening the form on a desktop-width viewport
- **WHEN** the booking form is rendered in a browser viewport 1280px wide
- **THEN** the form's visual presentation is unchanged from its current desktop appearance
