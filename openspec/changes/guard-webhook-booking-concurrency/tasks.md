## 1. Backend fix

- [ ] 1.1 In `BookingService::handleWebhook()`, for the `payment_intent.succeeded` branch, load
      the booking's `start_utc`/`end_utc` and wrap the existing `Payment`-create +
      status-update write in `withSlotGuard($start, $end, $booking->id, function () {...})`
      instead of the current bare `DB::transaction()`. Verify by reading the diff and confirming
      the write path now acquires the advisory lock before committing.
- [ ] 1.2 When `assertSlotAvailable()` throws inside that guarded write (conflict detected),
      catch it in `handleWebhook()`, still create the `Payment` row (the charge succeeded),
      and set the booking's status to `BookingStatus::REJECTED` instead of `APPROVED`. Verify
      by reading the diff.
- [ ] 1.3 Fire a `do_action` hook on the conflict path carrying the booking and payment so a
      notification can be wired to it later (email copy/UI is a separate concern — just ensure
      the hook fires with enough data to act on). Verify: the action name and payload are
      documented in a code comment or PR description.
- [ ] 1.4 Confirm the normal (non-conflict) webhook path is unaffected: signature verification,
      idempotency short-circuit on duplicate `transaction_id`, and the
      `payment_intent.payment_failed` / `charge.refunded` branches are untouched. Verify by
      re-reading `handleWebhook()` end to end.

## 2. Tests

- [ ] 2.1 Add a test that creates a booking, cancels or expires it, creates a second booking
      for the same slot, then processes a `payment_intent.succeeded` webhook for the *first*
      booking's payment intent — assert the first booking ends up `rejected` (not `approved`),
      the second booking remains `approved`/`pending` undisturbed, and a `Payment` row exists
      for the first booking. Verify: `composer test` passes with the new test.
- [ ] 2.2 Add a test for the normal case: webhook processed while the booking's original slot
      is still free — assert the booking is approved exactly as before. Verify: `composer test`
      passes.
- [ ] 2.3 Run the full suite and confirm no regression: `composer test`.

## 3. Manual verification

- [ ] 3.1 Using the Stripe CLI or dashboard test-webhook tool, manually replay a
      `payment_intent.succeeded` event against a booking that has since expired and been
      superseded by another booking for the same slot; confirm the response is a clean 200 and
      the database ends up in the state asserted by the test in 2.1.
