## Why

The customer form is the product's storefront, but it shows payment methods the business cannot
take, logs a Stripe error when no key is set, mixes inconsistent label styles with borderless
inputs inside the shadow DOM, has unlabeled controls, hardcodes English dates and placeholders,
ignores the customer's timezone, and strands the customer if the Stripe drawer is closed.

## What Changes

- Offer only the payment methods the site accepts (`accept_card` / `accept_cash`, with a
  fallback to the Stripe key); initialise Stripe only for the card step.
- One consistent, mobile-first design system inside the shadow DOM; inline calendar and time
  list replace popovers.
- Accessible labels, live-region errors, `aria-pressed` time slots, radio-group payment choice,
  focus movement between steps.
- All text translatable; dates, times and money formatted with the document language and
  `Intl`.
- Times shown according to `timezone_mode`, with the customer's local time when it differs.
- Card payment is an inline step that cannot be dismissed; success shows only the confirmation;
  `return_url` falls back to the current page.
- Customer form converted to TypeScript; dead code removed.

## Impact

- `ui/src/frontend/**`, legacy `ui/src/components/*.jsx` (TextInput, Button, DrawerPopup removed).
- Reads `window.soloBooking.accept_cash` / `accept_card` (set by `Shortcodes/BookingForm.php`).
