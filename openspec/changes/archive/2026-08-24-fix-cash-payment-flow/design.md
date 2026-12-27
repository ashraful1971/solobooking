## Context

`BookingService::createFromPublic()` (`classes/App/Services/BookingService.php:75-130`) computes
`$payable = $this->calculateDeposit($bookingType)` and sets
`status = $payable > 0 ? PENDING : APPROVED` with no branch on `$paymentMethod`. The only
downstream consumer of `PENDING` is `ExpirePendingBookings` (`classes/Hooks/Actions/ExpirePendingBookings.php`),
which expires anything `PENDING` for more than 24 hours — it has no concept of payment method.
`PaymentProcessor` (`classes/App/Services/PaymentProcessor.php:16-24`) only implements the
`stripe` gateway; passing `cash` throws, so it is never invoked for cash and no `Payment` row
is ever written for that path today. See `proposal.md` for the customer/business impact.

## Goals / Non-Goals

**Goals:**
- Cash bookings survive the expiry cron unconditionally.
- Cash bookings appear in the Payments list and dashboard revenue like card bookings do.
- `pending` keeps a single, unambiguous meaning: awaiting Stripe confirmation.

**Non-Goals:**
- Not introducing an owner approval step for cash bookings (they were already implicitly
  "confirmed" from the customer's point of view — the confirmation screen already tells them
  they're booked; this change makes the backend state match that promise).
- Not backfilling or migrating existing `pending` cash bookings sitting in production
  databases today — see the Migration Plan below for why, and what operators should do instead.
- Not changing the Stripe/card flow at all.

## Decisions

**Decision: cash bookings go straight to `approved`, not a new `pending_cash` status.**
Adding a third status would ripple through `BookingStatus::isTerminal()`, the admin status
filter, dashboard stat queries, and every place that currently treats `pending` and `approved`
as the only two non-terminal states. Reusing `approved` is the smaller change and matches how
the customer already experiences a cash booking (the confirmation screen currently tells them
they're booked immediately, regardless of backend status — see `add-card-payment-confirmation`
for the related front-end fix). Alternative considered: keep cash bookings `pending` but make
the cron skip non-Stripe bookings by checking `booking->payment_method` at expiry time — rejected
because it requires storing payment method on the booking row long-term for a check that only
matters during a 24-hour window, and it leaves cash bookings sitting in the same admin "pending
approval" bucket as bookings that are genuinely unpaid.

**Decision: create the `Payment` row directly in `BookingService::createFromPublic()`, not via
`PaymentProcessor`.** `PaymentProcessor` models a payment *gateway* (something with an API call
and a client secret); cash isn't a gateway. Forcing cash through that abstraction would mean
either adding a fake `CashGateway` that does nothing but satisfy the interface, or special-casing
it anyway. Writing the `Payment` row inline, immediately after the booking is created inside the
same `withSlotGuard()` transaction, is the more direct fix and matches how `handleWebhook()`
already writes a `Payment` row directly for the Stripe confirmation path.

## Risks / Trade-offs

- [Risk] A business that genuinely wants to review cash bookings before confirming them loses
  that gate. → Mitigation: this is out of scope for this fix (no such review workflow exists
  today for any payment method); if wanted, it's a separate, explicit feature, not a side effect
  of an expiry-cron bug fix.
- [Risk] Existing production installs may already have `pending` cash bookings incorrectly sitting
  in the database from before this fix. → Mitigation: no data migration is included; call this
  out explicitly in the changelog/upgrade notice so plugin operators know to manually check their
  Bookings list for stale cash `pending` rows once after upgrading, rather than silently leaving
  them to expire on the old buggy timer.

## Migration Plan

No schema migration is required — this is a behavior change in `BookingService`, not a schema
change. Deploy as a normal plugin update. Add a changelog line calling out the fix explicitly so
operators know to check for any cash bookings that may have already expired incorrectly before
this update landed.
