## ADDED Requirements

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
