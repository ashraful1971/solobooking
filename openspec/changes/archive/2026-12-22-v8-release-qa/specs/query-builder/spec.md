## ADDED Requirements

### Requirement: Sorting by whitelisted keys
`sort_by( $key, $direction, $allowed = null )` SHALL order by the column mapped to `$key` in `$allowed` or the model's `$sortable`, with a stable
tie-break on `id` (same direction) unless the column is `id` or `$allowed` is given; unknown keys and unmapped models SHALL leave the builder unchanged. A
direction other than asc/desc (any case) SHALL be treated as asc.

#### Scenario: Whitelisted key
- **WHEN** `sort_by( 'client', 'desc' )` is applied with `$sortable = array( 'client' => 'name' )`
- **THEN** the SQL ends `ORDER BY name DESC, id DESC`

#### Scenario: Unknown or hostile key
- **WHEN** `sort_by( 'name; DROP TABLE x' )` or `sort_by( 'password' )` is applied
- **THEN** no ORDER BY is added and no exception is thrown

#### Scenario: Stable pages
- **WHEN** ten bookings share one `status` and pages 1–3 of size 4 are fetched sorted by status
- **THEN** every booking appears exactly once across the pages

### Requirement: Aggregate queries with bound values
`select_raw( $expression, $bindings )`, `group_by()` and
`having( $alias, $operator, $value )` SHALL build aggregate queries with values bound in SQL order (select, where, having); `having` SHALL accept the
`where` operators, treat null as `IS NULL`/`IS NOT NULL` and validate the alias as an identifier.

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

## REMOVED Requirements

### Requirement: Whitelisted sorting
**Reason**: `order_by_nulls_last()` has no caller and is removed; a requirement cannot drop a scenario in place.
**Migration**: Replaced by "Sorting by whitelisted keys" with the same `sort_by()` behaviour.

### Requirement: Grouped aggregates
**Reason**: `sumBy()` has no caller and is removed.
**Migration**: Replaced by "Aggregate queries with bound values"; use `select_raw()` with `group_by()` for grouped sums.
