## 1. Model support

- [x] 1.1 Add `Booking::findByEmail(string $email, int $page, int $perPage = 20): array` (or
      equivalent) as a query scope returning paginated bookings matching an exact email. Verify
      with a unit test. Joined with the booking type's name (needed by the exporter's "Service"
      field). The eraser always calls this with `page = 1` regardless of the `$page` WordPress
      passes in — see the docblock/rationale in task 3.1.

## 2. Exporter

- [x] 2.1 Create a hook subscriber class registering a callback on
      `wp_privacy_personal_data_exporters` that, given an email and page, returns each matching
      booking's service, date/time, status, name, phone, email, and message in the
      `{group_id, group_label, item_id, data: [{name, value}]}` shape core expects, plus the
      `done` flag once the last page is reached. Verify with a test simulating the exporter
      callback directly.

## 3. Eraser

- [x] 3.1 In the same or a sibling class, register a callback on
      `wp_privacy_personal_data_erasers` that, given an email and page, updates each matching
      booking's `name`/`email`/`phone`/`description` to an anonymized placeholder (see
      design.md), leaves the booking row and its `Payment` record otherwise intact, and returns
      `{items_removed, items_retained, messages, done}` per core's expected shape. Verify with a
      test asserting the booking row still exists post-erasure with anonymized fields and
      unchanged service/date/time/status/amount. Implementation note beyond design.md: the
      eraser always queries `findByEmail($email, 1, ...)` — page 1 — instead of forwarding the
      `$page` core passes in. Each erased row's `email` becomes `''`, so it stops matching the
      original email; combined with genuine OFFSET-based paging, a second call at `OFFSET 20`
      would silently skip past — and never process — any remaining matches once the first batch
      shrinks the matching set. Always taking the next remaining batch at page 1 is correct and
      is the standard pattern for erasers that mutate the same rows they're querying; the
      exporter (which doesn't mutate data) still uses genuine `$page`-based OFFSET pagination
      via the same `findByEmail()`.

## 4. Privacy policy content

- [x] 4.1 Register suggested privacy-policy content via `wp_add_privacy_policy_content()`
      describing: what personal data is collected (name, phone, email, optional message) when a
      customer books; that payment data is sent to Stripe when card payment is used (cross
      -reference the disclosure added in `add-stripe-service-disclosure` for consistent wording);
      and that data is retained as part of the business's booking/scheduling records. Verify by
      viewing Settings → Privacy in wp-admin and confirming the content appears.

## 5. Wiring

- [x] 5.1 Register the new hook subscriber class in `solo-booking.php`'s `with_hooks([...])`
      list, following the existing pattern. Verify by reading the diff.

## 6. Tests and manual verification

- [x] 6.1 Run the full suite: `composer test`. 49/49 passing.
- [~] 6.2-6.3 Skipped: both require a live WordPress + MySQL instance (creating a real booking,
      then running Tools → Export/Erase Personal Data against it), not available in this
      environment. Left for manual QA before release. Verified instead with `php -l`,
      `composer test`, and `phpcs` (0 errors on all three changed/new files).
