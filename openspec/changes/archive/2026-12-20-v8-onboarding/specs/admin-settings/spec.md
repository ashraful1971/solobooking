## MODIFIED Requirements

### Requirement: Owner is warned when paid services cannot take payment
When neither cash nor card is available while an active service requires payment, Settings ->
Payments SHALL show a warning and the setup status SHALL report `payments_blocked`, which adds the required "Choose a payment method" step to the setup hero (and the narrow warning when bookings exist).

#### Scenario: Cash switched off without Stripe
- **WHEN** cash is off, Stripe is not connected and a paid service is active
- **THEN** `GET /setup` `payments_blocked` and options `payments_blocked` flags are true and the warning is shown

#### Scenario: Payments step is conditional
- **WHEN** `payments_blocked` is false
- **THEN** the setup hero lists no payments step and only shows the cash/card status footer
