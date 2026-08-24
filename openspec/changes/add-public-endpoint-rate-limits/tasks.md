## 1. Middleware changes

- [ ] 1.1 Refactor `RateLimitMiddleware` to accept a transient-key prefix, a max-requests count,
      and a window (seconds) — either via constructor parameters or by extracting the current
      hardcoded values into `protected` properties subclasses can override. Verify by reading
      the diff and confirming `PublicBookingMiddleware`'s existing 5/60s behavior for
      `/bookings/book` is unchanged.
- [ ] 1.2 Add a rate-limit middleware (new subclass or a configured instance) for `/nonce` at
      20 requests/60s, keyed under its own transient namespace.
- [ ] 1.3 Add one for `/all_booking_types` at 20 requests/60s, own transient namespace.
- [ ] 1.4 Add one for `/bookings/slots` at 30 requests/60s, own transient namespace.

## 2. Route wiring

- [ ] 2.1 Attach the new middleware to `Route::get('/nonce', ...)`,
      `Route::get('/all_booking_types', ...)`, and `Route::get('/bookings/slots', ...)` in
      `routes/api.php`. Verify by reading the diff.

## 3. Tests

- [ ] 3.1 Add a unit test asserting each of the three middleware instances returns a
      `429`-equivalent `WP_Error` after its configured limit is exceeded within the window, and
      allows requests again after the window resets (or the transient is cleared). Verify:
      `composer test` passes.
- [ ] 3.2 Add a test confirming the three new limits are tracked independently of the existing
      `/bookings/book` limit (exhausting one does not affect the others). Verify: `composer
      test` passes.
- [ ] 3.3 Run the full suite: `composer test`.

## 4. Manual verification

- [ ] 4.1 Manually complete a normal booking flow (load form, browse 3+ calendar months, submit
      a booking) and confirm no request is rejected by the new limits.
- [ ] 4.2 Manually script or curl-loop requests to `/bookings/slots` past the new threshold and
      confirm a `429` response is returned, then confirm normal access resumes after the window.
