## ADDED Requirements

### Requirement: Payments record when money was received and how much was refunded
A payment SHALL store `paid_at` (UTC, set when completed) and `refunded_amount` (minor units, default 0) as columns, set by every path that completes or refunds a payment. A migration SHALL add them with an index on `paid_at`, backfill from the legacy `data` JSON, be safe to re-run, and restore the JSON keys in `down()`.


#### Scenario: Webhook completes a payment
- **WHEN** `payment_intent.succeeded` completes a pending card payment
- **THEN** its `paid_at` is the receipt time in UTC and the booking is approved

#### Scenario: Mark as paid
- **WHEN** the owner marks a pending cash payment as paid
- **THEN** `paid_at` is set and any existing `data` is preserved

#### Scenario: Admin booking marked paid
- **WHEN** an admin creates a booking with `payment_status=paid`
- **THEN** the completed cash payment has `paid_at` set

#### Scenario: Backfill
- **WHEN** a completed payment has `data.paid_at` and `data.amount_refunded` = 500 and the migration runs, twice
- **THEN** `paid_at` equals the JSON value, `refunded_amount` is 500, a completed payment with no JSON uses `updated_at`, and the second run changes nothing

#### Scenario: Rollback
- **WHEN** `down()` runs on rows with both columns set
- **THEN** `data` holds `paid_at` and `amount_refunded` again and the columns and index are gone

#### Scenario: Uninstall
- **WHEN** the plugin is uninstalled
- **THEN** the payments table, with these columns, no longer exists

## MODIFIED Requirements

### Requirement: Partial refunds do not mark a payment refunded
`charge.refunded` SHALL set the payment to refunded only when the charge is fully refunded; otherwise the payment SHALL stay completed and record the refunded amount in `refunded_amount`.

#### Scenario: Partial refund
- **WHEN** a charge is refunded in part
- **THEN** the payment stays completed with `refunded_amount` set to the refunded amount

#### Scenario: Full refund
- **WHEN** a charge is refunded in full
- **THEN** the payment status is refunded and `refunded_amount` equals the payment amount
