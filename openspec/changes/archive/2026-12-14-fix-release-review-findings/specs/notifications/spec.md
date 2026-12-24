## ADDED Requirements

### Requirement: Paid conflicts are reported
When `solo_booking/payment_conflict` fires, the owner SHALL be emailed what happened, the customer's contact details and the amount, and told to refund in Stripe; the customer SHALL be emailed an apology, that the business will refund the payment, and a link to book again. Texts SHALL be translatable and escaped.

#### Scenario: Conflict
- **WHEN** a paid booking cannot be approved
- **THEN** both emails are sent

### Requirement: No cancellation email for past bookings
The customer SHALL NOT be emailed about cancelling a booking whose start is in the past.

#### Scenario: No-show
- **WHEN** the owner cancels a booking that started an hour ago
- **THEN** no customer email is sent

### Requirement: Owner learns of deposits to refund
The owner's self-cancellation email SHALL state a paid deposit and that it may need refunding.

#### Scenario: Paid deposit
- **WHEN** a customer cancels a booking with a paid deposit
- **THEN** the owner email shows the amount
