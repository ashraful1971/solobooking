# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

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
