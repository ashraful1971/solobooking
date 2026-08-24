## 1. Validation rule

- [ ] 1.1 Add an `exists` rule to `Core\Validation` (e.g. `exists:booking_type,id` or a
      simpler dedicated `existing_booking_type` rule) that queries `BookingType::query()->find()`
      and fails validation if the row is missing. Verify by unit-testing the rule directly with
      a known-bad id.
- [ ] 1.2 Add an `active_booking_type` rule (or extend the rule from 1.1 with a parameter) that
      additionally fails if the booking type exists but is archived/inactive. Verify similarly.
- [ ] 1.3 Apply the existence rule to `booking_type_id` in `StoreBookingRequest` (admin) and
      apply both the existence and active rules to `booking_type_id` in `PublicBookingRequest`.
      Verify by reading the diff against both request classes.

## 2. Defensive cleanup

- [ ] 2.1 In `BookingService::createFromAdmin`, `updateFromAdmin`, and `createFromPublic`, keep
      (or add, if missing) a defensive check that throws a clean `Exception`/`ValidationException`
      if `BookingType::query()->find()` still returns null at that point — covering the narrow
      race where a type is deleted between validation and this call — rather than letting a
      null-dereference `Error` propagate. Verify by reading the diff.

## 3. Tests

- [ ] 3.1 Add a test asserting a public booking request with a non-existent `booking_type_id`
      is rejected by validation with no booking created. Verify: `composer test` passes.
- [ ] 3.2 Add a test asserting a public booking request against an archived booking type is
      rejected. Verify: `composer test` passes.
- [ ] 3.3 Add a test asserting an admin booking request against an archived booking type is
      still accepted (no regression). Verify: `composer test` passes.
- [ ] 3.4 Add a test asserting an admin booking request with a non-existent `booking_type_id`
      is rejected. Verify: `composer test` passes.
- [ ] 3.5 Run the full suite: `composer test`.

## 4. Manual verification

- [ ] 4.1 Send `POST /wp-json/solo-booking/v1/bookings/book` with a `booking_type_id` far
      outside the real id range and confirm the response is a clean validation error (4xx with
      a message), not a 500.
