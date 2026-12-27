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
and currency as the received payment. On approval the payment becomes
`completed` and `paid_amount` equals the received amount. An event for another payment or booking
SHALL be ignored. A different amount or currency SHALL be logged, never approve the booking, and be
recorded as received so that the owner can refund it.

#### Scenario: Matching intent
- **WHEN** a succeeded intent matches the booking, amount and currency
- **THEN** the booking is approved and `paid_amount` equals the amount

#### Scenario: Wrong amount, currency or metadata key
- **WHEN** a succeeded intent has a different amount or currency
- **THEN** the booking is `rejected`, the payment is stored with the amount and currency received, and the event is logged
- **AND** an intent with only a generic `order_id` metadata key leaves the booking `pending`

#### Scenario: Business currency changed during checkout
- **WHEN** a card payment was started in USD, the business currency is changed to EUR, and the USD payment succeeds
- **THEN** the booking is approved and the payment is completed in USD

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
A payment SHALL store `paid_at` (UTC, set when completed) and `refunded_amount` (minor units, default 0) as columns, set by every path that completes or refunds a payment. `paid_at` SHALL be indexed.

#### Scenario: Webhook completes a payment
- **WHEN** `payment_intent.succeeded` completes a pending card payment
- **THEN** its `paid_at` is the receipt time in UTC and the booking is approved

#### Scenario: Mark as paid
- **WHEN** the owner marks a pending cash payment as paid
- **THEN** `paid_at` is set and any existing `data` is preserved

#### Scenario: Admin booking marked paid
- **WHEN** an admin creates a booking with `payment_status=paid`
- **THEN** the completed cash payment has `paid_at` set

#### Scenario: Uninstall
- **WHEN** the plugin is uninstalled
- **THEN** the payments table, with these columns, no longer exists

### Requirement: A booking can have several payments
Every payment SHALL belong to exactly one booking, and a booking MAY have any number of payments. Each payment SHALL store its purpose: `deposit` (part of the price, due at booking), `full` (the whole price) or `balance` (the rest of the price).

#### Scenario: Deposit then balance
- **WHEN** a $20 deposit on a $100 booking was received and the owner records the balance
- **THEN** the booking has a completed `deposit` payment of 2000 and a completed `balance` payment of 8000

#### Scenario: Whole price due at booking
- **WHEN** a client books a service whose deposit equals its price
- **THEN** the payment has the purpose `full`

#### Scenario: Payments cannot lose their booking
- **WHEN** a booking that has payments is deleted directly in the database
- **THEN** the database refuses it

### Requirement: Paid amount is the net of all payments
A booking's `paid_amount` SHALL always equal the sum of its completed payments less their refunds, after every action that receives or refunds money.

#### Scenario: Refund of one payment
- **WHEN** a booking has a completed 2000 deposit and a completed 8000 balance, and 500 of the deposit is refunded
- **THEN** `paid_amount` is 9500

#### Scenario: Full refund of one payment
- **WHEN** the 2000 deposit of that booking is refunded in full
- **THEN** `paid_amount` is 8000

### Requirement: Owners can record the balance
`POST bookings/{id}/balance` SHALL record the whole balance due as one completed cash payment received now, and return the booking. It SHALL answer 422 and record nothing when no balance is due. Only admins may call it.

#### Scenario: Balance after a deposit
- **WHEN** the owner records the balance of a confirmed $120 booking whose $30 deposit is paid
- **THEN** a completed cash payment of 9000 with `paid_at` is created, `paid_amount` is 12000 and `balance_due` is 0

#### Scenario: Service without a deposit
- **WHEN** the owner records the balance of a confirmed $50 booking that has no payment
- **THEN** a completed cash payment of 5000 with the purpose `full` is created

#### Scenario: Sent twice
- **WHEN** the same request is sent twice at the same moment
- **THEN** one payment is created and the other request gets 422

#### Scenario: Not signed in as an admin
- **WHEN** a user without `manage_options` sends the request
- **THEN** it is refused and no payment is created

### Requirement: Balance due follows what was received
A booking's `balance_due` SHALL be its price less all payments received, counted before refunds. It SHALL be 0 while one of its payments is pending and when the booking does not hold its time.

#### Scenario: Deposit still open
- **WHEN** a confirmed $120 booking has a pending $30 cash deposit
- **THEN** `balance_due` is 0

#### Scenario: Cancelled booking
- **WHEN** a $120 booking with a paid $30 deposit is cancelled
- **THEN** `balance_due` is 0

#### Scenario: Partly refunded deposit
- **WHEN** $10 of the paid $30 deposit of a confirmed $120 booking is refunded
- **THEN** `balance_due` stays 9000

### Requirement: Amounts keep their currency
Every booking and payment SHALL store the business currency at the time the booking is made. Admin screens, emails, CSV exports and the visitor's manage page SHALL show each amount in its stored currency. A card payment SHALL be charged in its booking's currency.

#### Scenario: Currency changed later
- **WHEN** a booking was made in USD and the business currency is changed to EUR
- **THEN** the booking dialog, its emails, both exports and the manage page still show its amounts in USD

#### Scenario: Balance after a change
- **WHEN** the owner records the balance of that booking
- **THEN** the new payment is stored in USD

### Requirement: Only needed gateway data is stored
With a card payment the plugin SHALL store the gateway's payment id and whether it was a live payment. It SHALL NOT store the client's email or other personal data in the payment, and API responses SHALL NOT include the stored gateway data.

#### Scenario: Card payment received
- **WHEN** a succeeded card payment that carries a receipt email is recorded
- **THEN** the stored payment does not contain that email
