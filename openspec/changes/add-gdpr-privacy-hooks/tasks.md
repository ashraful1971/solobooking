## 1. Model support

- [ ] 1.1 Add `Booking::findByEmail(string $email, int $page, int $perPage = 20): array` (or
      equivalent) as a query scope returning paginated bookings matching an exact email. Verify
      with a unit test.

## 2. Exporter

- [ ] 2.1 Create a hook subscriber class registering a callback on
      `wp_privacy_personal_data_exporters` that, given an email and page, returns each matching
      booking's service, date/time, status, name, phone, email, and message in the
      `{group_id, group_label, item_id, data: [{name, value}]}` shape core expects, plus the
      `done` flag once the last page is reached. Verify with a test simulating the exporter
      callback directly.

## 3. Eraser

- [ ] 3.1 In the same or a sibling class, register a callback on
      `wp_privacy_personal_data_erasers` that, given an email and page, updates each matching
      booking's `name`/`email`/`phone`/`description` to an anonymized placeholder (see
      design.md), leaves the booking row and its `Payment` record otherwise intact, and returns
      `{items_removed, items_retained, messages, done}` per core's expected shape. Verify with a
      test asserting the booking row still exists post-erasure with anonymized fields and
      unchanged service/date/time/status/amount.

## 4. Privacy policy content

- [ ] 4.1 Register suggested privacy-policy content via `wp_add_privacy_policy_content()`
      describing: what personal data is collected (name, phone, email, optional message) when a
      customer books; that payment data is sent to Stripe when card payment is used (cross
      -reference the disclosure added in `add-stripe-service-disclosure` for consistent wording);
      and that data is retained as part of the business's booking/scheduling records. Verify by
      viewing Settings → Privacy in wp-admin and confirming the content appears.

## 5. Wiring

- [ ] 5.1 Register the new hook subscriber class in `solo-booking.php`'s `with_hooks([...])`
      list, following the existing pattern. Verify by reading the diff.

## 6. Tests and manual verification

- [ ] 6.1 Run the full suite: `composer test`.
- [ ] 6.2 Manually create a test booking, then run Tools → Export Personal Data for its email
      and confirm the booking appears in the generated export.
- [ ] 6.3 Manually run Tools → Erase Personal Data for the same email and confirm the booking's
      name/phone/email/message are anonymized while the booking row (service, date/time,
      status, amount) and its payment record remain intact.
