## 1. Backend fix

- [ ] 1.1 In `BookingService::createFromPublic()`, branch the initial `status` on
      `$paymentMethod`: `cash` (or no payment required) sets `APPROVED`; `stripe` with a payable
      amount keeps `PENDING`. Verify by reading the diff and confirming the only remaining
      `PENDING` assignment path requires `paymentMethod === PaymentMethod::STRIPE`.
- [ ] 1.2 Immediately after the booking is created inside the existing `withSlotGuard()` write
      for the cash path, insert a `Payment` row (`method: cash`, `amount:` the payable amount
      computed for the booking, `status:` a value consistent with an in-person/completed
      payment per `PaymentStatus`) when the payable amount is greater than zero. Verify by
      creating a cash booking locally and confirming a row appears in `wp_sb_payments`.
- [ ] 1.3 Confirm `handleWebhook()` and the Stripe/card path are untouched — no behavior change
      for `payment_method: stripe`. Verify by re-reading `BookingService::createFromPublic()`
      and `handleWebhook()` and diffing against the pre-change version.

## 2. Tests

- [ ] 2.1 Add a unit or integration test asserting a cash booking with a payable deposit is
      created with status `approved` and produces a `Payment` row with method `cash`. Verify:
      `composer test` passes with the new test included.
- [ ] 2.2 Add a test asserting a Stripe booking with a payable amount is still created `pending`
      and produces no `Payment` row until the webhook fires. Verify: `composer test` passes.
- [ ] 2.3 Add a test asserting a free booking (no payable amount) is created `approved` with no
      `Payment` row, for both payment methods, confirming no regression on the existing
      free-booking path. Verify: `composer test` passes.
- [ ] 2.4 Run the full suite and confirm no existing test regresses: `composer test`.

## 3. Release notes

- [ ] 3.1 Add a changelog entry to `readme.txt` describing the fix and advising operators
      upgrading from an earlier version to check their Bookings list for any cash bookings
      that may have already been incorrectly expired. Verify: entry present under the next
      version's changelog section.
