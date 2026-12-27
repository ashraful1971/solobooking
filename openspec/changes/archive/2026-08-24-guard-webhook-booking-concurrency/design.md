## Context

`BookingService::withSlotGuard()` (`classes/App/Services/BookingService.php:312-328`) wraps a
write in `DB::withLock('booking', 5, ...)` and a transaction, then calls
`assertSlotAvailable()` (`:331-339`), which checks `Booking::isBooked()` — a query against
`status IN (approved, pending)` bookings with overlapping `start_utc`/`end_utc`
(`classes/App/Models/Booking.php:56-90`) — before the write commits. `handleWebhook()`
(`:204-262`) does not use this at all for the `payment_intent.succeeded` branch: it writes the
`Payment` row and updates the booking's status to `approved` directly inside a plain
`DB::transaction()` (`:224-245`), with no lock and no fresh conflict check. See `proposal.md`
for why this matters.

Note that `Booking::isBooked()` already excludes the booking being checked via `$excludeId`
when one is supplied (`Booking.php:63-64, 71`) — this matters because the webhook's own
booking is itself currently `pending` (or was) and would otherwise always "conflict with
itself."

## Goals / Non-Goals

**Goals:**
- Close the specific gap: webhook approval must not silently create an overlapping approved
  booking.
- Keep the fix local to `handleWebhook()` — no change to the lock/transaction primitives in
  `Core\DB`, no change to `assertSlotAvailable()`'s logic.

**Non-Goals:**
- Not changing how quickly the expiry cron runs, or adding webhook retries/backoff — this
  change makes the existing race safe, it doesn't try to make the race rarer.
- Not adding an automatic refund on conflict — see Decisions below for why that's flagged for
  manual handling instead.

## Decisions

**Decision: reuse `withSlotGuard()` for the webhook's approval write, with `$start`/`$end`
loaded from the existing booking row and `$excludeId` set to the booking's own id.** This is
the smallest change that gets the webhook approval under the exact same guarantee as every
other write, and keeps "what counts as a conflict" defined in exactly one place
(`assertSlotAvailable`). Alternative considered: give the webhook handler its own bespoke
lock/check — rejected, since maintaining two implementations of the same invariant is how this
kind of gap gets reintroduced later.

**Decision: on conflict, do not throw and roll back the payment record — record the payment
against the booking, mark the booking with a new terminal outcome (e.g. `rejected`, which
already exists and is treated as terminal by `BookingStatus::isTerminal()`), and leave a clear
signal for the owner.** The customer's card has already been charged by Stripe at this point;
silently discarding that context and throwing would leave a paid customer with no booking and
no visible record for the owner to act on. Rejected: automatically refunding via the Stripe API
inside the webhook handler — refunds are explicitly out of scope for this change (see the
`fix-cash-payment-flow` change's Non-Goals for the same reasoning about not expanding scope
inside a targeted bug fix); the owner needs to be the one to decide whether to refund or offer
the customer a different slot.

**Decision: use the existing `do_action('solo_booking/payment_completed', ...)` hook (or a new,
narrowly-scoped hook fired only on this conflict path) so `BookingMailer` / future notification
code can alert the owner.** Exact hook name and email copy are implementation detail for the
task list, not a spec-level concern — the spec only requires that the payment is recorded and
the booking is not approved into a conflicting slot.

## Risks / Trade-offs

- [Risk] This conflict path should be rare (it requires the exact expire-then-rebook-then-late-webhook
  sequence), so it may not be covered by manual QA before release. → Mitigation: cover it with a
  dedicated unit/integration test (see tasks.md) that simulates the sequence directly, rather than
  relying on reproducing the race by hand.
- [Risk] Marking the booking `rejected` after a successful charge could confuse an owner who
  doesn't understand why a "rejected" booking has an associated payment. → Mitigation: the task
  list should ensure the admin Bookings/Payments UI surfaces this case distinguishably (e.g. the
  payment note or booking notes field states the reason), even though the UI work itself may be
  handled as a small follow-up rather than blocking this backend fix.
