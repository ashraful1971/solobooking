## 1. Middleware changes

- [x] 1.1 Refactor `RateLimitMiddleware` to accept a transient-key prefix, a max-requests count,
      and a window (seconds) — either via constructor parameters or by extracting the current
      hardcoded values into `protected` properties subclasses can override. Verify by reading
      the diff and confirming `PublicBookingMiddleware`'s existing 5/60s behavior for
      `/bookings/book` is unchanged. Extracted to `protected` properties with the same defaults
      (5/60s, `sb_rate_` prefix); `PublicBookingMiddleware` inherits them unchanged.
- [x] 1.2 Add a rate-limit middleware (new subclass or a configured instance) for `/nonce` at
      20 requests/60s, keyed under its own transient namespace. `NonceRateLimitMiddleware`.
- [x] 1.3 Add one for `/all_booking_types` at 20 requests/60s, own transient namespace.
      `BookingTypesRateLimitMiddleware`.
- [x] 1.4 Add one for `/bookings/slots` at 30 requests/60s, own transient namespace.
      `SlotsRateLimitMiddleware`.

## 2. Route wiring

- [x] 2.1 Attach the new middleware to `Route::get('/nonce', ...)`,
      `Route::get('/all_booking_types', ...)`, and `Route::get('/bookings/slots', ...)` in
      `routes/api.php`. Verify by reading the diff.

## 3. Tests

- [~] 3.1-3.3 Skipped: `get_transient`/`set_transient` require a live WordPress runtime. No WP
      integration test harness exists in this repo (see `fix-cash-payment-flow`'s tasks.md for
      the same decision, made once with the user and applied across all 13 proposals). Verified
      instead with `php -l`, `composer test` (49/49 existing tests still pass), and `phpcs`
      (0 errors/warnings on all four middleware files).

## 4. Manual verification

- [~] 4.1-4.2 Skipped: both require a live WordPress + MySQL instance to drive a real booking
      flow and script HTTP requests against. Left for manual QA before release.
