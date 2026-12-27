## ADDED Requirements

### Requirement: The form is told which payment methods are offered
The page SHALL expose `soloBooking.accept_cash` and `soloBooking.accept_card` as booleans.
`accept_cash` is true unless the owner disabled cash; `accept_card` is true only when both
Stripe keys are configured.

#### Scenario: Defaults
- **WHEN** no payment options have been saved
- **THEN** `accept_cash` is true and `accept_card` is false

#### Scenario: Card only
- **WHEN** cash is disabled and both Stripe keys are set
- **THEN** `accept_cash` is false and `accept_card` is true
