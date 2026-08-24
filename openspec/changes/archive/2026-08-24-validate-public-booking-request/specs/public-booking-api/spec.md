## Purpose

Defines the validation contract for booking submissions (public and admin) — specifically what
must be true of a `booking_type_id` before a booking is created — so a malformed or stale
request fails cleanly instead of causing an unhandled server error.

## ADDED Requirements

### Requirement: booking_type_id must reference an existing booking type
Both the public booking submission endpoint and the admin booking create/update endpoints
SHALL reject a request whose `booking_type_id` does not correspond to an existing booking type
row, with a validation error, before any booking record is created or modified.

#### Scenario: Public booking with an unknown booking type id
- **WHEN** a customer submits a public booking with a `booking_type_id` that does not exist
- **THEN** the request is rejected with a validation error identifying the field
- **AND** no booking record is created

#### Scenario: Admin booking create/update with an unknown booking type id
- **WHEN** an admin request to create or update a booking specifies a `booking_type_id` that
  does not exist
- **THEN** the request is rejected with a validation error identifying the field
- **AND** no booking record is created or modified

#### Scenario: Valid booking type id
- **WHEN** a booking request specifies a `booking_type_id` that exists
- **THEN** validation of that field passes and processing continues as today

### Requirement: Public bookings are additionally restricted to active booking types
The public booking submission endpoint SHALL reject a `booking_type_id` that exists but has
been archived/deactivated by the business owner, since customers should only be able to book
services currently being offered. This restriction does not apply to the admin endpoint, which
may still record a booking against an archived type (e.g. for historical/off-menu bookings).

#### Scenario: Public booking against an archived booking type
- **WHEN** a customer submits a public booking with a `booking_type_id` that exists but is
  archived/inactive
- **THEN** the request is rejected with a validation error, consistent with the unknown-id case

#### Scenario: Admin booking against an archived booking type
- **WHEN** an admin creates or updates a booking with a `booking_type_id` that exists but is
  archived/inactive
- **THEN** the request is accepted, unaffected by this change
