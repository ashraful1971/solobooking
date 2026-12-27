# Spec Delta

## ADDED Requirements

### Requirement: Dashboard money is in the business currency
`days[].received` and `totals.received` SHALL include only payments in the current business currency.

#### Scenario: Old payments in another currency
- **WHEN** a 2000 USD and a 1000 EUR payment were received today and the business currency is EUR
- **THEN** `totals.received` is 1000

## MODIFIED Requirements

### Requirement: Timestamps are UTC
`created_at` and `updated_at` of every plugin table SHALL be written in UTC regardless of the database session timezone, so expiry, reminders and trends are correct.

#### Scenario: Non-UTC database session
- **WHEN** the database session timezone is -06:00
- **THEN** a new booking's `created_at` equals UTC now

#### Scenario: Services in a non-UTC session
- **WHEN** a service is created and changed while the database session timezone is -06:00
- **THEN** its `created_at` and `updated_at` are in UTC
