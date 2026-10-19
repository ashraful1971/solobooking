## Purpose

Defines the validation and abuse-protection contract for the public, unauthenticated booking
API — starting with the requirement that every public route is rate-limited per IP.

## ADDED Requirements

### Requirement: Every public route is rate-limited per IP
Every unauthenticated public route under the `solo-booking/v1` namespace SHALL enforce a
per-IP rate limit, using the same client-IP resolution already used by the booking-submission
endpoint (respecting `X-Forwarded-For` only when `TRUSTED_PROXY` is defined).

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
