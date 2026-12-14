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

### Requirement: Deposit respects the Stripe minimum
While card is accepted, a booking type with a payable deposit above 0 and below 50 minor units SHALL be rejected on save.

#### Scenario: Below minimum
- **WHEN** a type is saved with a 30-cent deposit and card is accepted
- **THEN** a validation error explains the minimum

### Requirement: Price and deposit inputs are bounded
Price and fixed deposit SHALL be integer cents between 0 and 100000000; the server SHALL reject
non-integer strings. The service form SHALL show an inline error and block saving for unreadable
or overlarge amounts.

#### Scenario: Absurd price
- **WHEN** the owner types 1e400
- **THEN** an inline error shows and Create is disabled

### Requirement: Service active toggle is named
The active switch on a service card SHALL have the accessible name "Active: <service name>".

#### Scenario: Switch name
- **WHEN** a screen reader reads the switch
- **THEN** it announces "Active: <service name>"
