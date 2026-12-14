# booking-types Specification

## Purpose

TBD - created by archiving change harden-booking-integrity. Update Purpose after archive.

## Requirements

### Requirement: Booking type money fields are validated integer cents
`price` and `deposit_amount` SHALL be non-negative integers (minor units). A `percent` deposit
SHALL be 0-100. A `fixed` deposit SHALL NOT exceed the price. Violations are rejected with a
validation error.

#### Scenario: Invalid amounts
- **WHEN** a booking type is saved with a negative or fractional price or deposit, a percent
  deposit above 100, or a fixed deposit above the price
- **THEN** the request is rejected with a validation error

#### Scenario: Valid amounts
- **WHEN** price is 5000 and the deposit is a fixed 2000, or a percent 100
- **THEN** the booking type is saved
