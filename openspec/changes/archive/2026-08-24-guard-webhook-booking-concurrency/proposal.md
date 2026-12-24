## Why

Every booking write in the app goes through `BookingService::withSlotGuard()` — a MySQL
advisory lock plus a transaction plus a fresh slot-conflict check — specifically so two
requests can never claim the same time slot (documented as a hard invariant in `CLAUDE.md`:
"Never insert/update a booking's slot outside it, or double-booking becomes possible"). The
Stripe webhook handler is the one write path that does not follow this rule:
`BookingService::handleWebhook()` approves a booking on `payment_intent.succeeded` by writing
directly to the `bookings` table (`classes/App/Services/BookingService.php:224-245`), with no
lock and no re-check that the slot is still free. If the original `pending` hold on that slot
expired (via the 24-hour cron) or was cancelled before a delayed webhook arrives, and another
customer has since booked that same slot, the webhook's approval can create two approved
bookings for the same time. This breaks the plugin's core data-integrity guarantee and must be
fixed before release.

## What Changes

- The webhook's booking-approval write (`payment_intent.succeeded` handling) is routed through
  the same lock-and-recheck mechanism every other booking write already uses, rather than
  writing to the bookings table directly.
- If the slot is no longer available by the time the webhook is processed (another booking now
  occupies it), the webhook handler does not silently approve a conflicting booking. It marks
  the booking as failed/rejected instead and the payment is recorded as needing manual
  reconciliation by the business owner (a paid slot that can no longer be honored is an
  operational problem, not a silent data-integrity violation).
- No change to the webhook's signature verification, idempotency handling (duplicate
  `transaction_id` short-circuit), or the `payment_intent.payment_failed` / `charge.refunded`
  branches — only the `payment_intent.succeeded` approval path changes.

## Capabilities

### New Capabilities
- `booking-concurrency`: the invariant that no two approved/pending bookings can ever occupy
  overlapping time on the same booking type, and that every write path that changes a
  booking's slot or approval state is subject to it.

## Impact

- `classes/App/Services/BookingService.php` (`handleWebhook`, `withSlotGuard`,
  `assertSlotAvailable`)
- `classes/App/Models/Payment.php` / `Booking.php` (status used when a paid slot can no longer
  be honored)
- `tests/Unit/` — needs a test simulating a webhook arriving after the slot was reclaimed by
  another booking
