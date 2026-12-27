## MODIFIED Requirements

### Requirement: Relation counts and existence
`with_count( $relation, $constraint = null )` SHALL add an integer `<relation>_count` attribute per row from a correlated sub-select over a `hasMany`
relation (honouring the constraint); `where_has` / `where_doesnt_have` SHALL filter by existence of related rows over a `hasMany` or `hasOne` relation. Unknown relations, and non-`hasMany` relations passed to `with_count`, throw `InvalidArgumentException`.

#### Scenario: Count per service
- **WHEN** service A has 2 bookings and service B has none and `BookingType::query()->with_count( 'bookings' )->get()` runs
- **THEN** A's `bookings_count` is `2`, B's is `0`, both integers, in one query

#### Scenario: Constrained count
- **WHEN** `with_count( 'bookings', fn ( $q ) => $q->holdingSlot() )` runs and A has one expired and one approved booking
- **THEN** A's `bookings_count` is 1

#### Scenario: Has / doesn't have
- **WHEN** `where_doesnt_have( 'bookings' )` runs
- **THEN** only B is returned; `where_has( 'bookings' )` returns only A

#### Scenario: Count with pagination
- **WHEN** a `with_count` query is paginated
- **THEN** `total` equals the number of base rows and `bookings_count` is present on each result

#### Scenario: Existence over hasOne
- **WHEN** `Payment::query()->where_has( 'booking', fn ( $q ) => $q->holdingSlot() )` runs and one payment's booking is cancelled
- **THEN** only payments whose booking holds a slot are returned, and `with_count( 'booking' )` throws
