## ADDED Requirements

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
`charge.refunded` SHALL set the payment to refunded only when the charge is fully refunded; otherwise the payment SHALL stay completed and record `amount_refunded`.

#### Scenario: Partial refund
- **WHEN** a charge is refunded in part
- **THEN** the payment stays completed with the refunded amount stored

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
