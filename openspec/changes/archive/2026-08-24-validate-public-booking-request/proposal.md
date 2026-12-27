## Why

`PublicBookingRequest` validates `booking_type_id` only as `required, integer`
(`classes/App/Http/Requests/PublicBookingRequest.php:13`) — it never checks that the id
actually refers to an existing booking type. `BookingService::createFromPublic()` then calls
`BookingType::query()->find((int) $data['booking_type_id'])->duration` with no null check
(`classes/App/Services/BookingService.php:76,86`). `BookingType::query()->find()` returns
`null` for an unknown id, so a request with a syntactically valid but non-existent
`booking_type_id` (e.g. a stale id from a cached page, or a deliberately malformed request)
throws an uncaught `Error` deep in the service layer instead of a clean validation failure. The
same gap exists in `createFromAdmin()`/`updateFromAdmin()` for admin-submitted requests. This
must return a normal 4xx validation error, not fail with a 500.

## What Changes

- `PublicBookingRequest` (and the admin `StoreBookingRequest`, which has the same gap) reject a
  `booking_type_id` that does not correspond to an existing, active booking type with a clear
  validation error, before the request reaches `BookingService`.
- `BookingService`'s create/update methods no longer need to null-check `$bookingType` for this
  case, since it can no longer be null by the time they run — but a defensive check is kept
  since a booking type could theoretically be deleted between validation and the guarded write
  (see design.md).

## Capabilities

### New Capabilities
- `public-booking-api`: the validation contract for the public, unauthenticated booking
  submission endpoint — this change covers the requirement that submissions are validated
  against real, active data before being processed, and what response the customer sees when
  they are not.

## Impact

- `classes/App/Http/Requests/PublicBookingRequest.php`
- `classes/App/Http/Requests/StoreBookingRequest.php`
- `classes/App/Services/BookingService.php` (defensive null-check retained per design.md)
- `classes/Core/Validation.php` (may need an `exists`-style rule if one doesn't already exist)
