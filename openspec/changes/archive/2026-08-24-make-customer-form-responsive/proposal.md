## Why

The customer-facing booking form's outer container is hardcoded to `basis-1/3` of the viewport
with no responsive breakpoint anywhere in `ui/src/frontend/` — a grep for `sm:`, `md:`, or
`lg:` Tailwind prefixes across that directory returns zero matches
(`ui/src/frontend/components/BookingForm.jsx:132`). On a typical phone viewport the entire
booking form — the plugin's primary customer-facing surface, embedded via the `[solo-booking]`
shortcode — renders at roughly a third of the screen width. Most bookings for a solo
service business happen from a phone. This is a release blocker.

## What Changes

- The booking form container and its internal layout (fields, calendar/time picker, payment
  method selector, confirmation screen) become fully responsive: full-width with sensible
  padding on narrow viewports, constrained width on desktop, matching the visual treatment
  already used consistently elsewhere in the plugin's Tailwind-based components.
- The date/time picker popovers are verified to remain usable (not clipped or overflowing) at
  narrow viewport widths, since they render inside a Shadow DOM and portal to
  `window.siteShadowRoot`.
- No change to the form's field set, validation, or submission logic — this is a layout-only
  fix.

## Capabilities

### New Capabilities
- `customer-booking-form`: the observable presentation contract for the public booking form —
  starting with the requirement that it renders usably across common device widths.

## Impact

- `ui/src/frontend/components/BookingForm.jsx`
- `ui/src/frontend/components/CalenderInput.jsx`
- `ui/src/frontend/components/StripeCheckout.jsx` (drawer sizing on narrow viewports)
- `ui/src/input.css` (any shared `.sb-*` layout tokens the form relies on)
