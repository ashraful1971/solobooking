## MODIFIED Requirements

### Requirement: Payments are read-only
The API SHALL NOT offer deletion, creation or modification of payments; `GET payments`, `GET payments/summary` and `GET payments/export` are read-only, and the only owner action on a payment is the booking's Mark as paid.

#### Scenario: Delete attempt
- **WHEN** `DELETE /payments/1` is requested
- **THEN** the route does not exist (404)

#### Scenario: No write verbs
- **WHEN** `POST /payments`, `PUT /payments/1` or `POST /payments/summary` is requested
- **THEN** the route does not exist (404)
