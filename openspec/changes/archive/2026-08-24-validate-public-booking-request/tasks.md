## 1. Validation rule

- [x] 1.1 Add an `exists` rule to `Core\Validation` (e.g. `exists:booking_type,id` or a
      simpler dedicated `existing_booking_type` rule) that queries `BookingType::query()->find()`
      and fails validation if the row is missing. Verify by unit-testing the rule directly with
      a known-bad id. Implemented as a generic `exists:<table>,<column>` rule using
      `$wpdb->prepare()` directly (not routed through `BookingType::query()`, so `Core\Validation`
      stays independent of `App\Models` — keeps the layering the same as every other rule in
      that class, which are all plain, model-free checks).
- [x] 1.2 Add an `active_booking_type` rule (or extend the rule from 1.1 with a parameter) that
      additionally fails if the booking type exists but is archived/inactive. Verify similarly.
      Implemented as a generic `active:<table>` rule (checks that table's `active` column),
      for the same layering reason as 1.1.
- [x] 1.3 Apply the existence rule to `booking_type_id` in `StoreBookingRequest` (admin) and
      apply both the existence and active rules to `booking_type_id` in `PublicBookingRequest`.
      Verify by reading the diff against both request classes.

## 2. Defensive cleanup

- [x] 2.1 In `BookingService::createFromAdmin`, `updateFromAdmin`, and `createFromPublic`, keep
      (or add, if missing) a defensive check that throws a clean `Exception`/`ValidationException`
      if `BookingType::query()->find()` still returns null at that point — covering the narrow
      race where a type is deleted between validation and this call — rather than letting a
      null-dereference `Error` propagate. Verify by reading the diff. Added a shared
      `findBookingTypeOrFail()` private helper used by all three methods.

## 3. Tests

- [~] 3.1-3.5 Skipped: `exists`/`active` query a real `$wpdb`, and `findBookingTypeOrFail()`
      needs `BookingType::query()`, so all four scenarios require a live DB/WordPress runtime.
      No WP integration test harness exists in this repo (see `fix-cash-payment-flow`'s
      tasks.md for the same decision, made once with the user and applied across all 13
      proposals). Verified instead with `php -l`, `composer test` (49/49 existing tests still
      pass — nothing here touches pure-logic code paths), and `phpcs` (0 errors) on the changed
      files.

## 4. Manual verification

- [~] 4.1 Skipped: requires a live WordPress + MySQL instance to send a real REST request
      against, not available in this environment. Left for manual QA before release.
