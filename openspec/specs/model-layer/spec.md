# model-layer Specification

## Purpose

TBD - created by archiving change laravel-style-core. Update Purpose after archive.

## Requirements

### Requirement: Models are hydrated and guarded
Queries run through a model SHALL return instances of that model with typed attributes.
Writes through a model's builder SHALL store only its `$fillable` columns.

#### Scenario: Typed attributes
- **WHEN** a booking is loaded
- **THEN** `id`, `amount` and `paid_amount` are integers and the JSON response carries numbers

#### Scenario: Mass assignment
- **WHEN** `id` or `created_at` is passed to `create()` or `update()`
- **THEN** those values are not written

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

### Requirement: Missing records are 404
`findOrFail()` SHALL throw `ModelNotFoundException`, which the API maps to a 404 response.

#### Scenario: Missing booking
- **WHEN** a booking that does not exist is shown, cancelled or deleted
- **THEN** the response is 404 "Booking not found."

### Requirement: Models declare scopes and sortable keys
A model SHALL declare reusable query fragments as static `scopeName( QueryBuilder $query, ...$args )` methods and the keys a client may sort by as `$sortable` (public key => column).

#### Scenario: Sortable map
- **WHEN** `Booking` declares `$sortable` and `sort_by( 'date' )` is applied
- **THEN** the query orders by the mapped column

### Requirement: Booking and service scopes
`Booking` SHALL expose `holdingSlot`, `matching` (customer name, email, phone or service name; no-op on a blank term), `status` (no-op for `''`/`'all'`) and `clients`; `BookingType` SHALL expose `offered`. Existing static callers keep their results.

#### Scenario: Matching scope
- **WHEN** `Booking::query()->matching( 'mass' )->get()` runs and a booking matches by customer name and another by service name
- **THEN** both are returned and `Booking::search( 'mass' )` returns the same IDs

#### Scenario: Matching combined with a status filter
- **WHEN** `Booking::query()->status( 'approved' )->matching( 'ana' )->paginate()` runs
- **THEN** a pending booking for Ana is excluded and `total` counts only approved matches

#### Scenario: Existing callers
- **WHEN** the dashboard, setup checklist and payment settings run after the refactor
- **THEN** their results are identical to before (existing integration tests pass unchanged)

### Requirement: Count attributes are typed
The `<relation>_count` attribute produced by `with_count` SHALL be cast to integers and appear in `toArray()`.

#### Scenario: JSON number
- **WHEN** a service with two bookings is serialised after `with_count( 'bookings' )`
- **THEN** its JSON has `"bookings_count": 2` as a number

### Requirement: Client groups are queryable
`Booking::query()->clients()` SHALL group non-expired bookings by lower-cased email with booking count, total paid, last and next slot-holding booking and confirmed count, so
filters ("returning": confirmed count >= 2; "no next booking": next booking null), sorting and search apply before pagination. `ClientService::list()` results SHALL be unchanged.

#### Scenario: Returning filter
- **WHEN** Ana has 2 approved bookings and Ben has 1 approved and 1 cancelled and `having( 'confirmed_count', '>=', 2 )` is applied
- **THEN** only Ana is listed and `total` is 1

#### Scenario: No next booking
- **WHEN** Ana has a future approved booking and Ben only past ones
- **THEN** `having( 'next_booking', null )` lists only Ben

#### Scenario: Existing clients behaviour
- **WHEN** the existing ClientsTest scenarios run (grouping by case-insensitive email, latest name, totals, last/next, search, pagination)
- **THEN** they pass without modification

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
