## Why

`BookingService::createFromPublic()` marks any booking with a payable deposit as `PENDING`
regardless of the chosen payment method (`classes/App/Services/BookingService.php:88`). The
hourly `ExpirePendingBookings` cron then expires every `PENDING` booking older than 24 hours
with no awareness of payment method (`classes/Hooks/Actions/ExpirePendingBookings.php:27-36`).
A customer who books and selects cash has their booking silently deleted from the schedule if
the owner does not open the dashboard and manually approve it within a day. Separately, no
`Payment` row is ever created for a cash booking, so `paid_amount` is recorded as if collected
even though nothing was, and the Payments admin screen never reflects the cash transaction.
This is a direct revenue-loss and data-integrity defect and must be fixed before release.

## What Changes

- Cash bookings with a payable deposit/amount are created directly as `APPROVED` (the owner is
  trusted to collect cash in person, same as if no payment were required at all) instead of
  `PENDING`, so the expiry cron never touches them.
- `PENDING` becomes exclusively the "awaiting Stripe payment confirmation" state; the expiry
  cron's behavior is unchanged but now only ever affects bookings genuinely awaiting a card
  payment.
- A `Payment` row is created for cash bookings at booking time (method `cash`, status
  reflecting that it is collected in person, not through the gateway) so the Payments screen
  and dashboard revenue figures include cash bookings correctly.
- **BREAKING (data)**: any already-`PENDING` cash booking in an existing install is a pre-existing
  instance of this bug; no migration is added to retroactively fix historical rows, only new
  bookings are affected by the corrected logic.

## Capabilities

### New Capabilities
- `booking-payments`: the rules governing how a booking's payment method determines its
  initial status, and how/when a `Payment` record is created for each method.

### Modified Capabilities
(none — no existing capability spec predates this change)

## Impact

- `classes/App/Services/BookingService.php` (`createFromPublic`, `calculateDeposit` usage)
- `classes/App/Services/PaymentProcessor.php`
- `classes/App/Models/Payment.php`
- `classes/Hooks/Actions/ExpirePendingBookings.php` (behavior unchanged, but now scoped
  correctly by construction)
- `tests/Unit/` — needs a new test covering that a cash booking is created `APPROVED` with a
  `Payment` row, and that a card booking is unaffected
