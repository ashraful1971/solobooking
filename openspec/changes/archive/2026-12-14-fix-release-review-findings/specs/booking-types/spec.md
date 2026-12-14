## ADDED Requirements

### Requirement: Deposit respects the Stripe minimum
While card is accepted, a booking type with a payable deposit above 0 and below 50 minor units SHALL be rejected on save.

#### Scenario: Below minimum
- **WHEN** a type is saved with a 30-cent deposit and card is accepted
- **THEN** a validation error explains the minimum
