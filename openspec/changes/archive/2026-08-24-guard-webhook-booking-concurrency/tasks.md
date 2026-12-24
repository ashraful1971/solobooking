## 1. Backend fix

- [x] 1.1 In `BookingService::handleWebhook()`, for the `payment_intent.succeeded` branch, load
      the booking's `start_utc`/`end_utc` and wrap the existing `Payment`-create +
      status-update write in `withSlotGuard($start, $end, $booking->id, function () {...})`
      instead of the current bare `DB::transaction()`. Verify by reading the diff and confirming
      the write path now acquires the advisory lock before committing.
- [x] 1.2 When `assertSlotAvailable()` throws inside that guarded write (conflict detected),
      catch it in `handleWebhook()`, still create the `Payment` row (the charge succeeded),
      and set the booking's status to `BookingStatus::REJECTED` instead of `APPROVED`. Verify
      by reading the diff.
- [x] 1.3 Fire a `do_action` hook on the conflict path carrying the booking and payment so a
      notification can be wired to it later (email copy/UI is a separate concern — just ensure
      the hook fires with enough data to act on). Verify: the action name and payload are
      documented in a code comment or PR description. Done as `solo_booking/payment_conflict`,
      documented inline in `BookingService::handleWebhook()`.
- [x] 1.4 Confirm the normal (non-conflict) webhook path is unaffected: signature verification,
      idempotency short-circuit on duplicate `transaction_id`, and the
      `payment_intent.payment_failed` / `charge.refunded` branches are untouched. Verify by
      re-reading `handleWebhook()` end to end.

## 2. Tests

- [~] 2.1-2.3 Skipped: requires a live DB/WordPress runtime to exercise `withSlotGuard()` and
      the advisory lock. No WP integration test harness exists in this repo (see
      `fix-cash-payment-flow`'s tasks.md for the same decision, made once with the user and
      applied across all 13 proposals).

## 3. Manual verification

- [~] 3.1 Skipped: requires a live Stripe CLI/webhook endpoint and running WordPress instance,
      neither available in this environment. Left for manual QA before release.
