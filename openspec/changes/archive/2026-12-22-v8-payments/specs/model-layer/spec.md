## MODIFIED Requirements

### Requirement: Relations are eager loaded
`with('relation')` SHALL load a `belongsTo`, `hasOne` or `hasMany` relation for all results in one extra
query, and an unloaded relation SHALL load on first access. A `hasOne` relation yields the first related
record or `null`.

#### Scenario: Eager load
- **WHEN** three bookings of two types are loaded with `with('bookingType')`
- **THEN** two queries run and each booking exposes its type

#### Scenario: hasOne
- **WHEN** three payments, one without a booking, are loaded with `with('booking')`
- **THEN** two queries run, two payments expose their booking and the third's `booking` is `null`

## ADDED Requirements

### Requirement: Payment scopes
`Payment` SHALL provide chainable scopes: `inPeriod( Period )` (effective date `paid_at`, else `created_at`,
within the period's UTC bounds), `received()` (completed), `state()`, `method()`, `matching()` (client,
service, transaction id or reference), `cashToCollect()` and `forList()`, plus `netAmount()` (amount less
`refunded_amount`) so every consumer shares one definition of net receipts.

#### Scenario: Period uses the effective date
- **WHEN** a completed payment created 40 days ago was received today and a pending one was created today
- **THEN** `inPeriod( today )` returns both and `inPeriod( last month )` returns neither

#### Scenario: Net amount
- **WHEN** a completed 2000 payment has `refunded_amount` 500
- **THEN** `netAmount()` is 1500 and a fully refunded payment is not in `received()`
