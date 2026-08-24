## 1. Backend fix

- [x] 1.1 In `BookingService::createFromPublic()`, branch the initial `status` on
      `$paymentMethod`: `cash` (or no payment required) sets `APPROVED`; `stripe` with a payable
      amount keeps `PENDING`. Verify by reading the diff and confirming the only remaining
      `PENDING` assignment path requires `paymentMethod === PaymentMethod::STRIPE`.
- [x] 1.2 Immediately after the booking is created inside the existing `withSlotGuard()` write
      for the cash path, insert a `Payment` row (`method: cash`, `amount:` the payable amount
      computed for the booking, `status:` a value consistent with an in-person/completed
      payment per `PaymentStatus`) when the payable amount is greater than zero. Verify by
      creating a cash booking locally and confirming a row appears in `wp_sb_payments`.
- [x] 1.3 Confirm `handleWebhook()` and the Stripe/card path are untouched — no behavior change
      for `payment_method: stripe`. Verify by re-reading `BookingService::createFromPublic()`
      and `handleWebhook()` and diffing against the pre-change version.

## 2. Tests

- [~] 2.1-2.4 Skipped: these require a live DB/WordPress runtime (real `$wpdb`, transactions,
      `GET_LOCK`) to exercise `withSlotGuard()`/`BookingService::createFromPublic()`. This repo
      has no WP integration test harness (no wp-env/MySQL, no `$wpdb` mocking) — only pure-logic
      classes are unit-tested today. Decided with the user to skip DB-backed tests across all 13
      proposals rather than build that harness as a side effect of this fix. Setting up a WP
      integration test harness is tracked as separate future work.

## 3. Release notes

- [x] 3.1 Added a changelog bullet to `readme.txt` under `= 1.0.0 =` (the plugin has not shipped
      a release yet — every prior fix commit landed under the same unreleased 1.0.0 entry, so
      this follows existing convention rather than cutting a new version). The
      "check for already-expired bookings" advisory doesn't apply pre-release, so it was omitted.
