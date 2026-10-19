# booking-payments Specification

## Purpose

Defines how a public booking's payment method determines its initial status and what
payment record, if any, is created at booking time, so cash and card bookings are both
tracked correctly and neither is lost to the pending-expiry cron.

## Requirements

### Requirement: Cash bookings are approved immediately
When a customer books with `payment_method: cash`, the system SHALL create the booking with
status `approved`, never `pending`, regardless of whether a deposit or full amount is payable.

#### Scenario: Cash booking with a required deposit
- **WHEN** a customer submits a public booking for a service with a fixed or percentage
  deposit and selects cash as the payment method
- **THEN** the created booking has status `approved`
- **AND** the booking is not touched by the pending-booking expiry cron at any later time

#### Scenario: Cash booking with no payment required
- **WHEN** a customer submits a public booking for a service with no deposit configured
- **THEN** the created booking has status `approved`, consistent with the cash case above

### Requirement: Only card payments start in a pending state
`pending` status is reserved for bookings awaiting Stripe payment confirmation. The
pending-booking expiry cron SHALL only ever expire bookings that were created awaiting a card
payment.

#### Scenario: Card booking awaiting payment
- **WHEN** a customer submits a public booking for a service with a payable amount and selects
  Stripe as the payment method
- **THEN** the created booking has status `pending`
- **AND** it is eligible for expiry by the cron if left unconfirmed for more than 24 hours

### Requirement: A payment record is created for cash bookings
The system SHALL create a `Payment` record for every cash booking at booking time, so cash
transactions are visible in payment history and included in revenue figures on the same basis
as card payments.

#### Scenario: Cash booking produces a payment record
- **WHEN** a customer completes a public booking with cash as the payment method and a payable
  amount greater than zero
- **THEN** a `Payment` record exists for that booking with method `cash` and an amount equal to
  the amount due at booking (deposit or full price)

#### Scenario: No payment record for a free booking
- **WHEN** a customer completes a public booking for a service with no payable amount
- **THEN** no `Payment` record is created, consistent with current behavior for zero-amount
  bookings
