# query-builder Specification

## Purpose

TBD - created by archiving change harden-booking-integrity. Update Purpose after archive.

## Requirements

### Requirement: QueryBuilder generates safe, correct conditions
The builder SHALL group OR conditions as `(AND conditions) OR (o1) OR (o2)` (valid SQL even
with only OR conditions), compile null comparisons with `=`/`!=`/`<>` to `IS NULL` /
`IS NOT NULL` (other operators with null are an error), accept only whitelisted comparison
operators, accept only plain `column` or `table.column` identifiers, and refuse to run
`update()` or `delete()` without a WHERE condition (a condition group, between, range or
exists counts as a condition).

#### Scenario: Null comparison
- **WHEN** `where('value', null)` is built
- **THEN** the SQL contains `value IS NULL`

#### Scenario: Unsafe input
- **WHEN** an operator or column name is not whitelisted
- **THEN** the builder throws before any SQL runs

#### Scenario: Unscoped write
- **WHEN** `delete()` or `update()` is called with no conditions
- **THEN** an exception is thrown and no rows change

### Requirement: Model scopes are chainable
A model SHALL be able to declare `public static function scopeName( QueryBuilder $query, ...$args ): ?QueryBuilder`,
callable as `Model::query()->name(...$args)` and statically as `Model::name(...$args)`. Builder methods take precedence over
scopes of the same name; an unknown method throws `BadMethodCallException`.

#### Scenario: Chain after other conditions
- **WHEN** `Booking::query()->where( 'name', 'Ana' )->holdingSlot()->get()` runs
- **THEN** only Ana's bookings whose status holds a slot are returned

#### Scenario: Static shortcut
- **WHEN** `Booking::holdingSlot()->count()` runs
- **THEN** it equals `Booking::query()->holdingSlot()->count()`

#### Scenario: Unknown method
- **WHEN** `Booking::query()->nope()` is called
- **THEN** a `BadMethodCallException` is thrown and no SQL runs

### Requirement: Optional conditions with when()
`when( $condition, $then, $else = null )` SHALL apply `$then` to the builder only when `$condition` is truthy (else `$else`), and always return the builder.

#### Scenario: Skipped filter
- **WHEN** `when( '' !== $status, fn ( $q ) => $q->where( 'status', $status ) )` is called with `$status = ''`
- **THEN** the generated SQL has no status condition

#### Scenario: Applied filter
- **WHEN** the same call runs with `$status = 'approved'`
- **THEN** only approved rows are returned

### Requirement: Grouped conditions and column search
`where_group( $callback )` and `or_where_group( $callback )` SHALL compile the conditions built inside the callback into one
parenthesised clause (nested groups allowed) that combines with outer conditions without leaking. `search( $columns, $term )` SHALL
match `$term` literally (LIKE wildcards escaped) in any listed column, validate each column as an identifier, and do nothing for a blank term.

#### Scenario: Search does not escape other filters
- **WHEN** `where( 'status', 'approved' )->search( array( 'name', 'email', 'phone' ), 'ana' )` runs
- **THEN** the SQL is `status = 'approved' AND (name LIKE … OR email LIKE … OR phone LIKE …)` and a pending booking named Ana is not returned

#### Scenario: Literal wildcard
- **WHEN** the term is `100%`
- **THEN** only rows containing the literal text `100%` match

#### Scenario: Blank term
- **WHEN** the term is `'  '`
- **THEN** no condition is added

#### Scenario: Groups count as scope for writes
- **WHEN** `delete()` is called on a builder whose only condition is a group
- **THEN** it runs; with no conditions it still throws

#### Scenario: Unsafe column
- **WHEN** a search column is `name; DROP TABLE x`
- **THEN** an exception is thrown before any SQL runs

### Requirement: Half-open date ranges
`where_range( $column, $from, $to )` SHALL add `column >= from AND column < to`.

#### Scenario: Boundary row
- **WHEN** a row is stamped exactly at `$to`
- **THEN** it is not returned, and a row stamped exactly at `$from` is

### Requirement: Whitelisted sorting
`sort_by( $key, $direction, $allowed = null )` SHALL order by the column mapped to `$key` in `$allowed` or the model's `$sortable`, with a stable
tie-break on `id` (same direction) unless the column is `id` or `$allowed` is given; unknown keys and unmapped models SHALL leave the builder unchanged. A
direction other than asc/desc (any case) SHALL be treated as asc. `order_by_nulls_last()` SHALL order non-NULL values first.

#### Scenario: Whitelisted key
- **WHEN** `sort_by( 'client', 'desc' )` is applied with `$sortable = array( 'client' => 'name' )`
- **THEN** the SQL ends `ORDER BY name DESC, id DESC`

#### Scenario: Unknown or hostile key
- **WHEN** `sort_by( 'name; DROP TABLE x' )` or `sort_by( 'password' )` is applied
- **THEN** no ORDER BY is added and no exception is thrown

#### Scenario: Stable pages
- **WHEN** ten bookings share one `status` and pages 1–3 of size 4 are fetched sorted by status
- **THEN** every booking appears exactly once across the pages

#### Scenario: Nulls last
- **WHEN** `order_by_nulls_last( 'next_booking' )` is applied to rows with and without a value
- **THEN** rows with a value come first in ascending order, rows without come last

### Requirement: Totals cover the full match, before pagination
`paginate()` SHALL apply all conditions, grouping and having before LIMIT/OFFSET and report `total` for the whole match, ignoring any
limit/offset set earlier. `count()` and `exists()` on a grouped query SHALL count groups.

#### Scenario: Filtered total
- **WHEN** 23 bookings match a filter and page 3 of size 10 is requested
- **THEN** `total` is 23, `count` is 3 and `has_more` is false

#### Scenario: Prior limit ignored
- **WHEN** `limit( 2 )->paginate( 1, 10 )` runs over 5 rows
- **THEN** 5 rows and `total` 5 are returned

#### Scenario: Grouped total
- **WHEN** 7 bookings belong to 3 distinct emails and the query is grouped by email
- **THEN** `count()` is 3 and `paginate( 1, 2 )` returns 2 results with `total` 3

### Requirement: Chunked iteration over the same query
`chunk( $size, $callback )` SHALL pass every row of the query (all filters and sort kept) to `$callback( array $models, int $page )` in pages of `$size` (keyset on `id` for id order, offset for other orders; a query with limit/offset set is refused),
stop when the callback returns `false`, and fall back to `id ASC` when the query has no ordering. Eager loads SHALL apply per chunk.

#### Scenario: Export equals filtered list
- **WHEN** a query with 23 matches is chunked by 10
- **THEN** the callback sees 10, 10 and 3 rows, in the list's order, and the union equals `get()`

#### Scenario: Early stop
- **WHEN** the callback returns `false` on the first chunk
- **THEN** no further chunk is fetched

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

### Requirement: Grouped aggregates
`sumBy( $groupColumn, $column )` SHALL return `array<string,int>` of sums per group value. `select_raw( $expression, $bindings )`, `group_by()` and
`having( $alias, $operator, $value )` SHALL build aggregate queries with values bound in SQL order (select, where, having); `having` SHALL accept the
`where` operators, treat null as `IS NULL`/`IS NOT NULL` and validate the alias as an identifier.

#### Scenario: Sum by method
- **WHEN** payments of 1000 and 500 exist for `stripe` and 300 for `cash` and `sumBy( 'method', 'amount' )` runs
- **THEN** the result is `array( 'stripe' => 1500, 'cash' => 300 )` with integer values

#### Scenario: Having on an aggregate
- **WHEN** bookings of 3 emails are grouped by `LOWER(email)` with `COUNT(*) AS n` and `having( 'n', '>=', 2 )`
- **THEN** only emails with at least two bookings are returned

#### Scenario: Having null
- **WHEN** `having( 'next_booking', null )` is applied
- **THEN** only groups whose `next_booking` is NULL are returned

#### Scenario: Bound values in select
- **WHEN** `select_raw( 'SUM(status = %s) AS n', array( 'approved' ) )` is combined with a where value and a having value
- **THEN** each value reaches its own placeholder (a result asserted against hand-computed data)

#### Scenario: Unsafe alias
- **WHEN** `having( 'n; --', '>', 1 )` is called
- **THEN** an exception is thrown before any SQL runs

### Requirement: Having without grouping
`count()` and `paginate()` SHALL honour `having()` on queries with `with_count()` or `select_raw()` aliases even without `group_by()`.

#### Scenario: Having on a relation count
- **WHEN** `BookingType::query()->with_count( 'bookings' )->having( 'bookings_count', '>', 0 )` is counted and paginated and only one of two services has bookings
- **THEN** `count()` is 1 and `paginate( 1, 10 )` has `total` 1 and one result

### Requirement: Chunking is safe under change
`chunk()` SHALL refuse a query that has limit/offset, and in default id order SHALL NOT skip rows when earlier rows are deleted during iteration.

#### Scenario: Rows deleted mid-iteration
- **WHEN** the callback deletes each chunk's rows while chunking by 2 over 5 rows in id order
- **THEN** every row is seen exactly once

#### Scenario: Non-unique custom order
- **WHEN** 10 rows share one status and are chunked by 4 with `sort_by( 'status' )`
- **THEN** each row is seen exactly once

#### Scenario: Limit set
- **WHEN** `limit( 3 )->chunk( 2, … )` is called
- **THEN** an exception is thrown and no chunk runs

### Requirement: Raw ordering expressions with bound values
`QueryBuilder::order_by_raw( $expression, $bindings )` SHALL append a developer-written ORDER BY
expression, in call order with `order_by()` entries, binding its values after the WHERE and HAVING
values. `count()` and `paginate()` totals SHALL ignore raw orders and their bindings; `chunk()` SHALL
keep them.

#### Scenario: Upcoming first, then past
- **WHEN** a query is ordered with `order_by_raw('end_utc > %s DESC', [now])`, `order_by_raw('CASE WHEN end_utc > %s THEN start_utc END ASC', [now])`, then `order_by('start_utc','DESC')`, filtered with `where('status', 'approved')`, and paginated
- **THEN** the SQL binds the status value before both `now` values, rows ending after now come first by start ascending, the rest by start descending, and `total` equals the unpaginated count

#### Scenario: Chunk keeps raw order
- **WHEN** the same query is chunked by 2
- **THEN** the chunks concatenate to the paginated order
