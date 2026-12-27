## ADDED Requirements

### Requirement: Owner is warned when paid services cannot take payment
When neither cash nor card is available while an active service requires payment, Settings ->
Payments SHALL show a warning and the Get started checklist SHALL include a required payments step.

#### Scenario: Cash switched off without Stripe
- **WHEN** cash is off, Stripe is not connected and a paid service is active
- **THEN** the dashboard `setup.payments_blocked` and options `payments_blocked` flags are true and the warning is shown
