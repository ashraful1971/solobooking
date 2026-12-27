## MODIFIED Requirements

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

## ADDED Requirements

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
