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
payment, 30 minutes after creation, and SHALL run at least every 5 minutes.

#### Scenario: Card booking awaiting payment
- **WHEN** a customer submits a public booking for a service with a payable amount and selects
  Stripe as the payment method
- **THEN** the created booking has status `pending`, `paid_amount` 0, and a `pending` Stripe
  payment for the amount due
- **AND** it is expired by the cron if left unconfirmed for more than 30 minutes

#### Scenario: Recent pending booking keeps its slot
- **WHEN** the cron runs and a pending booking is 20 minutes old
- **THEN** the booking stays `pending`

### Requirement: A payment record is created for cash bookings
The system SHALL create a `Payment` record for every cash booking at booking time with status
`pending` (cash is collected at the appointment), and the booking's `paid_amount` SHALL be 0
until money is actually received.

#### Scenario: Cash booking produces a payment record
- **WHEN** a customer completes a public booking with cash as the payment method and a payable
  amount greater than zero
- **THEN** the booking is `approved` with `paid_amount` 0
- **AND** a `Payment` record exists with method `cash`, status `pending` and an amount equal to
  the amount due at booking

#### Scenario: No payment record for a free booking
- **WHEN** a customer completes a public booking for a service with no payable amount
- **THEN** no `Payment` record is created

### Requirement: Only offered payment methods are accepted
Cash SHALL be accepted unless the `accept_cash` option is `'0'`. Stripe SHALL be accepted only
when both the publishable and secret keys are configured. A public booking with a payable
amount using a method that is not offered SHALL fail with a validation error and create no
booking.

#### Scenario: Cash disabled
- **WHEN** `accept_cash` is `'0'` and a customer books with cash
- **THEN** the request is rejected with a validation error and no booking exists

#### Scenario: Stripe not configured
- **WHEN** either Stripe key is missing and a customer books with Stripe
- **THEN** the request is rejected with a validation error and no booking exists

### Requirement: Stripe webhooks are verified against the booking
A `payment_intent.succeeded` event SHALL approve a booking only when the intent's
`sb_booking_id` metadata identifies a booking whose pending Stripe payment has the same amount
and whose currency equals the configured currency. On approval the payment becomes
`completed` and `paid_amount` equals the received amount. Any mismatch SHALL be logged and
ignored, leaving the booking unchanged.

#### Scenario: Matching intent
- **WHEN** a succeeded intent matches the booking, amount and currency
- **THEN** the booking is approved and `paid_amount` equals the amount

#### Scenario: Wrong amount, currency or metadata key
- **WHEN** a succeeded intent has a different amount or currency, or only a generic
  `order_id` metadata key
- **THEN** the booking stays `pending` and the event is logged

### Requirement: A failed card payment does not release the slot
`payment_intent.payment_failed` SHALL NOT change the booking's status, because Stripe allows
the customer to retry; abandonment is handled by expiry.

#### Scenario: Failure then successful retry
- **WHEN** a payment fails and a later retry succeeds
- **THEN** the booking remains `pending` after the failure and is `approved` after the retry

### Requirement: Card needs the webhook secret
Card payment SHALL be offered, and accepted by the booking API, only when the publishable key, secret key and webhook signing secret are all set. The admin Payments panel SHALL show "Connected" only in that case and otherwise list what is missing.

#### Scenario: Webhook secret missing
- **WHEN** both keys are set but the webhook secret is empty
- **THEN** the form offers cash only and a card booking request is rejected

### Requirement: Webhook payments match the intent created for the booking
The PaymentIntent id SHALL be stored in `payments.transaction_id` when the intent is created, and a succeeded event SHALL apply only when its intent id, amount and currency match. Intents SHALL carry `sb_site` metadata and a site-unique idempotency key.

#### Scenario: Intent from another site
- **WHEN** a succeeded event names this booking id but a different intent id
- **THEN** it is ignored and logged

### Requirement: Webhook never revives a cancelled booking
A succeeded payment SHALL approve only a pending or expired booking whose slot is free. A booking approved by the owner SHALL keep its status while the payment is recorded and `paid_amount` set. Any other booking SHALL follow the conflict path (payment recorded, booking rejected, `solo_booking/payment_conflict` fired). The duplicate check SHALL run inside the booking lock so concurrent deliveries apply once.

#### Scenario: Cancelled booking
- **WHEN** a payment succeeds for a cancelled booking
- **THEN** the booking is rejected and the conflict notification is sent

#### Scenario: Redelivery
- **WHEN** the same event is delivered twice
- **THEN** one confirmation is sent

### Requirement: Partial refunds do not mark a payment refunded
`charge.refunded` SHALL set the payment to refunded only when the charge is fully refunded; otherwise the payment SHALL stay completed and record the refunded amount in `refunded_amount`.

#### Scenario: Partial refund
- **WHEN** a charge is refunded in part
- **THEN** the payment stays completed with `refunded_amount` set to the refunded amount

#### Scenario: Full refund
- **WHEN** a charge is refunded in full
- **THEN** the payment status is refunded and `refunded_amount` equals the payment amount

### Requirement: Only unpaid card holds expire
The expiry job SHALL expire only pending bookings whose payment is a pending Stripe payment.

#### Scenario: Owner-set pending
- **WHEN** a pending booking has no card payment and is older than the hold
- **THEN** it stays pending

### Requirement: Stripe minimum charge
A card payment below 50 minor units SHALL be refused with a validation error at booking time, and a service whose payable deposit is between 1 and 49 SHALL NOT be saved while card is accepted.

#### Scenario: Tiny deposit
- **WHEN** a service is saved with a 30-cent deposit and card is accepted
- **THEN** the save is rejected with a message

### Requirement: Payments record when money was received and how much was refunded
A payment SHALL store `paid_at` (UTC, set when completed) and `refunded_amount` (minor units, default 0) as columns, set by every path that completes or refunds a payment. A migration SHALL add them with an index on `paid_at`, backfill from the legacy `data` JSON, be safe to re-run, and restore the JSON keys in `down()`.

#### Scenario: Webhook completes a payment
- **WHEN** `payment_intent.succeeded` completes a pending card payment
- **THEN** its `paid_at` is the receipt time in UTC and the booking is approved

#### Scenario: Mark as paid
- **WHEN** the owner marks a pending cash payment as paid
- **THEN** `paid_at` is set and any existing `data` is preserved

#### Scenario: Admin booking marked paid
- **WHEN** an admin creates a booking with `payment_status=paid`
- **THEN** the completed cash payment has `paid_at` set

#### Scenario: Backfill
- **WHEN** a completed payment has `data.paid_at` and `data.amount_refunded` = 500 and the migration runs, twice
- **THEN** `paid_at` equals the JSON value, `refunded_amount` is 500, a completed payment with no JSON uses `updated_at`, and the second run changes nothing

#### Scenario: Rollback
- **WHEN** `down()` runs on rows with both columns set
- **THEN** `data` holds `paid_at` and `amount_refunded` again and the columns and index are gone

#### Scenario: Uninstall
- **WHEN** the plugin is uninstalled
- **THEN** the payments table, with these columns, no longer exists
