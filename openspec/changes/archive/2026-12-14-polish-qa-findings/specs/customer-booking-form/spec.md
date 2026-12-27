## ADDED Requirements

### Requirement: Unbookable paid services are explained up front
When the chosen service requires payment and no payment method is available, the form SHALL show
a notice naming the business contact and SHALL NOT show the schedule, details or submit controls.

#### Scenario: Cash off and no Stripe
- **WHEN** a customer chooses a service with a payable amount above zero
- **THEN** "This service can't be booked online right now." appears with the business contact and no submit button exists
