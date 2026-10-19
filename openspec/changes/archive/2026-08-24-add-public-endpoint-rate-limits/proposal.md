## Why

Three public, unauthenticated REST routes have no rate limiting at all:
`GET /solo-booking/v1/nonce`, `GET /solo-booking/v1/all_booking_types`, and
`GET /solo-booking/v1/bookings/slots` (`routes/api.php:36-38`) — only
`POST /bookings/book` is protected, via `PublicBookingMiddleware` (which itself extends
`RateLimitMiddleware`, `classes/App/Http/Middlewares/PublicBookingMiddleware.php:15`).
`/bookings/slots` in particular runs a booking-type lookup and (on a cache miss) a full month's
slot generation against the database for attacker-controlled `type`/`month`/`year` parameters
(`classes/App/Http/Controllers/BookingController.php:140-168`,
`classes/App/Services/SlotService.php:30-42`) — the 5-minute transient cache limits repeat cost
for the *same* month/type, but an attacker can trivially vary those parameters across a wide
range to keep generating fresh, uncached work. `/nonce` is also unlimited, which weakens the
nonce gate `PublicBookingMiddleware` relies on, since an attacker can mint unlimited valid
nonces ahead of a booking-submission flood. This is a denial-of-service and resource-abuse gap
that should be closed before release.

## What Changes

- `GET /nonce`, `GET /all_booking_types`, and `GET /bookings/slots` each get a per-IP rate
  limit, using the same underlying mechanism as the existing `RateLimitMiddleware` /
  `PublicBookingMiddleware`.
- The limit thresholds are set appropriately looser than the booking-submission limit (5
  requests/60s), since these are read-only endpoints hit multiple times during normal, legitimate
  use of a single page load (fetching the nonce once, booking types once, and slots on every
  calendar month navigation) — see design.md for the specific numbers and rationale.
- No change to the existing `/bookings/book` rate limit or to any authenticated admin route.

## Capabilities

### New Capabilities
- `public-booking-api`: (if not already introduced by a prior applied change) — adds the
  requirement that every unauthenticated, public route is rate-limited per IP, not just the
  booking-submission endpoint.

## Impact

- `routes/api.php` (attach middleware to the three currently-open routes)
- `classes/App/Http/Middlewares/RateLimitMiddleware.php` (parameterize the threshold rather
  than hardcoding one limit for all consumers, or add sibling subclasses — see design.md)
