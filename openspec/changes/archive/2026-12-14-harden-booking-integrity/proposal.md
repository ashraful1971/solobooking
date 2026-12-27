## Why

A review of the booking backend found money, availability and information-leak defects:
cash bookings are recorded as paid, Stripe webhooks trust unverified metadata, failed
payments free slots Stripe still lets customers retry, buffer time is only a display
concern, the slot cache goes stale across booking types, and internal error messages
reach clients. None has shipped yet, so behaviour can change without a migration path.

## What Changes

- Cash is an owner setting (`accept_cash`, default on); Stripe is only offered when both
  keys are set. The booking form receives `accept_cash` / `accept_card` booleans.
- `paid_amount` means money actually received. Cash bookings are approved with a PENDING
  cash payment and `paid_amount = 0`; card bookings carry a PENDING Stripe payment row that
  records the amount owed and becomes COMPLETED on a verified webhook.
- Stripe intents carry `sb_booking_id`; the webhook verifies booking, amount and currency
  before approving, otherwise it logs and ignores the event.
- `payment_intent.payment_failed` no longer rejects the booking; unpaid card holds expire
  after 30 minutes, swept every 5 minutes.
- Buffer time (per type, else global `buffer_after`) is enforced when saving a booking and
  when offering slots.
- One global slot-cache version, bumped from a single method on every change that can alter
  availability.
- API errors expose messages only for validation and deliberate 4xx errors; all else is a
  generic 500 and is logged.
- Booking type price/deposit are validated as non-negative integer cents with sensible limits.
- QueryBuilder: grouped OR, `IS NULL`, operator whitelist, identifier validation, and a
  refusal to update/delete without a WHERE.
- `TRUSTED_PROXY` becomes `SOLO_BOOKING_TRUSTED_PROXY`.

## Impact

Affected code: `BookingService`, `SlotService`, `Booking`, `PaymentSettings` (new),
`Stripe`, `ExpirePendingBookings`, `ApiExceptionHandler`, `QueryBuilder`,
`BookingTypeRequest`, option/booking-type/booking controllers, `BookingForm`,
`RateLimitMiddleware`. New dev dependencies: `wp-phpunit/wp-phpunit`,
`yoast/phpunit-polyfills`, plus an integration test suite.
