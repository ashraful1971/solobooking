# public-booking-api Specification

## Purpose
Defines the validation contract for booking submissions (public and admin) — specifically what
must be true of a `booking_type_id` before a booking is created — so a malformed or stale
request fails cleanly instead of causing an unhandled server error.

## Requirements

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

### Requirement: Every public route is rate-limited per IP
Every unauthenticated public route under the `solo-booking/v1` namespace SHALL enforce a
per-IP rate limit, using the same client-IP resolution already used by the booking-submission
endpoint (respecting `X-Forwarded-For` only when `SOLO_BOOKING_TRUSTED_PROXY` is defined).

#### Scenario: Nonce endpoint is rate-limited
- **WHEN** a single IP requests `GET /nonce` more times than its allotted limit within the
  limit's time window
- **THEN** further requests from that IP receive a `429 Too Many Requests` response until the
  window resets

#### Scenario: Booking types endpoint is rate-limited
- **WHEN** a single IP requests `GET /all_booking_types` more times than its allotted limit
  within the limit's time window
- **THEN** further requests from that IP receive a `429 Too Many Requests` response until the
  window resets

#### Scenario: Slots endpoint is rate-limited
- **WHEN** a single IP requests `GET /bookings/slots` (across any combination of `type`,
  `month`, `year` parameters) more times than its allotted limit within the limit's time window
- **THEN** further requests from that IP receive a `429 Too Many Requests` response until the
  window resets

### Requirement: Read endpoints allow enough legitimate traffic for one page visit
The rate limit thresholds for `/nonce`, `/all_booking_types`, and `/bookings/slots` SHALL be
high enough that a single legitimate visitor completing a normal booking flow — including
browsing multiple calendar months before picking a date — does not get rate-limited.

#### Scenario: Normal booking flow is unaffected
- **WHEN** a customer loads the booking form once, browses three different calendar months
  before picking a date, and completes a booking, all within a few minutes
- **THEN** none of their requests to `/nonce`, `/all_booking_types`, or `/bookings/slots` are
  rejected by the rate limit

### Requirement: Cached slots are invalidated by any change that affects availability
Monthly slots are cached, but a cached month SHALL never be served after a booking is
created, edited, cancelled, deleted, expired or changed by a payment webhook, or after a
schedule exception, availability option or booking type changes. One global invalidation
SHALL cover every booking type, because a booking blocks time for all types.

#### Scenario: Booking one type updates another type's slots
- **WHEN** a booking is made for type A after type B's month was cached
- **THEN** the next slots request for type B no longer offers that time

#### Scenario: Cancel, delete or expiry frees the time
- **WHEN** a booking is cancelled, deleted, or expired by the cron
- **THEN** the next slots request for any type offers the time again
