## ADDED Requirements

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
