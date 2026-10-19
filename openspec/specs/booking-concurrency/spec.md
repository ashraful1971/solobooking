# booking-concurrency Specification

## Purpose
Guarantees that no two bookings can ever hold overlapping approved or pending time on the same
booking type, by requiring every write that changes a booking's slot or moves it into an
approved/pending state to go through the same lock-and-recheck guard.

## Requirements

### Requirement: Every slot-affecting write is serialized through the slot guard
Any code path that creates a booking, changes a booking's time, or transitions a booking into
`pending` or `approved` status SHALL acquire the booking advisory lock, run inside a
transaction, and re-check slot availability before committing, using the same mechanism as
`BookingService::withSlotGuard()`.

#### Scenario: Admin creates or edits a booking
- **WHEN** an admin creates a new booking or edits an existing booking's date/time
- **THEN** the write is serialized against every other slot-affecting write and fails with a
  conflict error if the slot is no longer available

#### Scenario: Public booking is created
- **WHEN** a customer submits a public booking
- **THEN** the write is serialized against every other slot-affecting write and fails with a
  conflict error if the slot is no longer available

#### Scenario: A Stripe webhook approves a booking
- **WHEN** a `payment_intent.succeeded` webhook event is processed and the associated booking
  is not already `approved`
- **THEN** the approval write is serialized against every other slot-affecting write using the
  same guard, not written directly

### Requirement: A webhook cannot approve a booking into a conflicting slot
If, at the time a `payment_intent.succeeded` webhook is processed, the booking's slot now
overlaps a different approved or pending booking (for example because the original booking
expired or was cancelled and the slot was reclaimed), the system SHALL NOT approve the
original booking into that conflicting slot.

#### Scenario: Slot reclaimed before a delayed webhook arrives
- **WHEN** a booking's hold on a slot has expired or been cancelled, a different booking has
  since been approved or is pending for the same slot, and a `payment_intent.succeeded`
  webhook for the original booking is then processed
- **THEN** the original booking is not approved into that slot
- **AND** the payment is recorded against the original booking so the business owner can see a
  paid slot that could not be honored and follow up (e.g. refund or manual rescheduling)

#### Scenario: Normal webhook confirmation with no conflict
- **WHEN** a `payment_intent.succeeded` webhook is processed and the booking's original slot is
  still free of any other approved or pending booking
- **THEN** the booking is approved as today, with the payment recorded against it
