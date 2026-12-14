## ADDED Requirements

### Requirement: Timestamps are UTC
`created_at` and `updated_at` of bookings and payments SHALL be written in UTC regardless of the database session timezone, so expiry, reminders and trends are correct.

#### Scenario: Non-UTC database session
- **WHEN** the database session timezone is -06:00
- **THEN** a new booking's `created_at` equals UTC now

### Requirement: Revenue nets out partial refunds
Revenue SHALL subtract the refunded amount recorded on completed payments.

#### Scenario: Partial refund
- **WHEN** a 2000 payment has 500 refunded
- **THEN** revenue counts 1500
