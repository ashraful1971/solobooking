# query-builder Specification

## Purpose

TBD - created by archiving change harden-booking-integrity. Update Purpose after archive.

## Requirements

### Requirement: QueryBuilder generates safe, correct conditions
The builder SHALL group OR conditions as `(AND conditions) OR (o1) OR (o2)` (valid SQL even
with only OR conditions), compile null comparisons with `=`/`!=`/`<>` to `IS NULL` /
`IS NOT NULL` (other operators with null are an error), accept only whitelisted comparison
operators, accept only plain `column` or `table.column` identifiers, and refuse to run
`update()` or `delete()` without a WHERE condition.

#### Scenario: Null comparison
- **WHEN** `where('value', null)` is built
- **THEN** the SQL contains `value IS NULL`

#### Scenario: Unsafe input
- **WHEN** an operator or column name is not whitelisted
- **THEN** the builder throws before any SQL runs

#### Scenario: Unscoped write
- **WHEN** `delete()` or `update()` is called with no conditions
- **THEN** an exception is thrown and no rows change
