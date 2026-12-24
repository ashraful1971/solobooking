## Context
Core already has a small builder (`where`, `or_where`, `where_in`, `where_between`, `paginate`,
`countBy`, `with`). Gaps found in the audit:
- No grouped WHERE; `search` across columns is faked with `or_where` (which ORs against the whole AND set).
- `paginate()` counts before applying LIMIT (correct totals for the filtered match) but `count()` is
  wrong for grouped queries (returns the first group's count) and ignores a caller-set limit.
- Model "scopes" are plain static methods returning a builder (`Booking::holdingSlot()`), so they cannot
  be chained after other conditions.
- `group_by()` takes unvalidated strings; `order_by` accepts any `[A-Za-z0-9_.]+` column, so a request
  value must never reach it without a whitelist.
- Day bucketing and local→UTC maths live in `DashboardService`; DST/zone edge cases are untested there.

Conventions kept: PHP 7.4 (arrow functions allowed; no named args/match/enums), snake_case for new
builder methods (matches `where_in`, `order_by`), camelCase where the neighbour is camelCase
(`countBy` → `sumBy`), scopes are camelCase model methods. Raw SQL stays inside `QueryBuilder`.

## Decisions

### D1 Scopes: static `scopeFoo(QueryBuilder $q, ...)`, forwarded by `__call`/`__callStatic`
```php
class Booking extends Model {
	public static function scopeHoldingSlot( QueryBuilder $query ): QueryBuilder {
		return $query->where_in( 'status', BookingStatus::HOLDING_SLOT );
	}
}
Booking::query()->holdingSlot()->where( 'start_utc', '>=', $now )->get();   // chainable
Booking::holdingSlot()->get();                                               // static sugar, same call
```
`QueryBuilder::__call($name, $args)` looks up `scope` + ucfirst(name) on the bound model and calls it
with the builder first; a scope returning null keeps the builder; no match → `BadMethodCallException`.
`Model::__callStatic` is `static::query()->$name(...$args)`. Real builder methods always win, so a
scope must not reuse a builder method name (`search`, `when`, …) — `Booking::search()` (id list, used by
privacy/tests) stays a real static and the scope is called `matching`.
Rejected: instance scopes (rows are hydrated results, not query starters); Laravel `#[Scope]`
attributes (PHP 8); a global-scope registry (nothing needs it; YAGNI).

### D2 `when( $condition, callable $then, ?callable $else = null )`
Calls `$then($this, $condition)` when truthy (the result is ignored, the builder is returned).
Use: `->when( '' !== $status, fn ( $q ) => $q->where( 'status', $status ) )`. Used by every filtered list
(C5–C8) so services do not branch around chains. PHP 7.4 arrow functions are fine.

### D3 Grouped conditions and `search()`
```php
public function where_group( callable $callback );      // AND ( ... )
public function or_where_group( callable $callback );   // OR  ( ... ) — alternative to the AND set, like or_where
public function search( array $columns, string $term );  // no-op when trim($term) === ''
```
`$callback( QueryBuilder $group )` receives a fresh builder on the same table/model; its own
where/or_where/between/nested groups compile (with the same grouping rule as the outer builder) into
one parenthesised clause, bindings registered in SQL order. `search()` is
`where_group` of `LIKE` on each column (`QueryBuilder::like()` escaping, columns validated by
`assertIdentifier`), so `search(['name','email','phone'],'ana')` → `(name LIKE x OR email LIKE x OR phone LIKE x)` and
can be AND-ed with a status filter without leaking. `assertScoped()` counts groups as conditions.
Rejected: a free-form `where_raw` (unsafe surface; every concrete need is covered by groups/having).

### D4 Sorting whitelist: `$sortable` + `sort_by()`
```php
protected static $sortable = array( 'date' => 'start_utc', 'client' => 'name', 'status' => 'status' ); // public key => column
public function sort_by( ?string $key, ?string $direction = 'asc', ?array $allowed = null );
```
`$allowed` overrides the model's map (used by grouped queries whose sortable keys are aliases, e.g.
`'bookings' => 'bookings_count'`). Unknown/empty key or no map → builder unchanged (never throws, never
reaches SQL). Direction is `asc|desc` case-insensitive, anything else → `asc`. A stable tie-break is
appended: `id` in the same direction when the column is not `id` and the table has no alias-only grouping
(grouped queries pass `$allowed` and add their own tie-break), so paginated pages never repeat/skip rows.
`order_by_nulls_last( string $column, string $direction = 'ASC' )` emits `col IS NULL ASC, col <dir>` (the
"nearest upcoming booking first, clients without one last" client default).
Rejected: a generic `order_by( $request->sort )` (injection surface); NULLS LAST inside `sort_by`
(forces a function on every sorted column and hurts indexes).

### D5 Date bounds: `where_range( $column, $from, $to )` half-open
`column >= %s AND column < %s`. `where_between` stays (inclusive, existing callers). Reporting periods use
`[start, nextLocalMidnight)` so a row stamped exactly at the boundary is counted once and 23h/25h DST days
need no `23:59:59` hacks. `where_date` (wraps the column in `DATE()`, ignores zone and indexes) is **not**
used for periods. Rejected: `where_date_between` (same defects).

### D6 Totals before pagination, chunking for export
`paginate( $page, $limit )` already counts the filtered match before LIMIT; the change makes it explicit
and robust: it counts a clone with limit/offset/order removed, and for grouped queries counts groups with
`SELECT COUNT(*) FROM ( <grouped select> ) AS sb_groups`. The same builder object is the one passed to
`chunk()` for export, so list and CSV can never drift:
```php
public function chunk( int $size, callable $callback ): void;  // callback( array $models, int $page ); return false to stop
```
`chunk()` runs on a clone, adds `id ASC` as the final tie-break when the query has no ordering (a
caller's sort order is kept), and uses limit/offset. Rejected: keyset iteration (user-defined sorts make
it unreliable); a `cursor()` generator (no consumer needs row-at-a-time).
`BookingExport` switches to `chunk(500, …)` so models (with eager-loaded payment/type) are released per
chunk; the CSV string is still assembled in memory (non-goal: streaming).

### D7 Aggregates and per-row counts
```php
public function with_count( string $relation, ?callable $constraint = null );   // adds `<relation>_count` column
public function where_has( string $relation, ?callable $constraint = null );     // EXISTS (...)
public function where_doesnt_have( string $relation, ?callable $constraint = null );
public function sumBy( string $groupColumn, string $column ): array;             // array<string,int> — integer minor units
public function select_raw( string $expression, array $bindings = array() );     // aggregate select with bound values
public function having( string $alias, $operator, $value = null );               // same operators/NULL rules as where()
```
`with_count('bookings')` on `BookingType` compiles a correlated sub-select from the model's `hasMany`
relation (`(SELECT COUNT(*) FROM sb_bookings WHERE sb_bookings.booking_type_id = sb_booking_types.id) AS bookings_count`),
the select list becomes `table.*, <counts>`, the builder casts that alias to int when hydrating (other `*_count` columns are left alone),
and the optional constraint (`fn ( $q ) => $q->holdingSlot()`) is compiled into the sub-select with its
bindings merged **ahead of** WHERE bindings (`compile()` collects select bindings first).
Only `hasMany` is supported (belongsTo counts are meaningless). `where_has` uses the same sub-select
as `EXISTS`. `select_raw` is the single escape hatch for aggregate expressions; it lives in
`QueryBuilder` (allowed raw SQL), takes only developer-written text and values via bindings.
`having` validates the alias with `assertIdentifier`, reuses `compile_condition` and binds in
SQL order (select → where → having). `count()`/`exists()` on a grouped query count groups.
Rejected: a JOIN API (every use is a count/exists/aggregate; joins would force aliasing everywhere);
`withSum`/`withAvg` (no consumer; add when C8 needs it); `sumBy` returning floats (money is ints).

### D8 Client aggregates rewritten on the layer (proof of the grouped path)
```php
public static function scopeClients( QueryBuilder $query, ?string $now = null ): QueryBuilder {
	$now = $now ?? gmdate( 'Y-m-d H:i:s' );
	$in  = implode( ',', array_fill( 0, count( BookingStatus::HOLDING_SLOT ), '%s' ) );
	$own = array_merge( array( $now ), BookingStatus::HOLDING_SLOT );
	return $query
		->where( 'status', '!=', BookingStatus::EXPIRED )
		->select_raw( 'LOWER(email) AS client_key, MAX(id) AS latest_id, COUNT(*) AS bookings_count, SUM(paid_amount) AS total_paid, MAX(start_utc) AS activity_utc' )
		->select_raw( "MAX(CASE WHEN start_utc < %s AND status IN ({$in}) THEN start_local END) AS last_booking", $own )
		->select_raw( "MIN(CASE WHEN start_utc >= %s AND status IN ({$in}) THEN start_local END) AS next_booking", $own )
		->select_raw( 'SUM(status = %s) AS confirmed_count', array( BookingStatus::APPROVED ) )
		->group_by( 'client_key' );
}
// Later (C7), no new SQL:
Booking::query()->clients()
	->when( $returning, fn ( $q ) => $q->having( 'confirmed_count', '>=', 2 ) )
	->when( $noNext,    fn ( $q ) => $q->having( 'next_booking', null ) )
	->sort_by( $sort, $dir, Booking::CLIENT_SORTABLE )
	->paginate( $page, 10 );
```
Search over *any* booking of the client (current behaviour: `HAVING SUM(name LIKE … ) > 0`) is a scope
detail: `->select_raw('SUM(name LIKE %s OR email LIKE %s OR phone LIKE %s) AS matches', …)->having('matches','>',0)`.
Name/phone of the latest booking are fetched with one extra `Booking::query()->where_in('id', $latestIds)`
(replacing the self-JOIN). Behaviour and the JSON of `GET /clients` stay identical; `ClientsTest` is the
safety net. "Returning" (≥2 confirmed) and "no next booking" are therefore one `having()` each in C7.
If this rewrite cannot be made byte-identical in behaviour it is dropped from C2 and left for C7 (task 5.3 is a gate).

### D9 `Support\Period` and `Support\Series`
```php
final class Period {
	public const MAX_DAYS = 366;
	public static function between( string $startDate, string $endDate, TimezoneService $tz ): self;       // inclusive, Y-m-d, local
	public static function preset( string $name, TimezoneService $tz, ?DateTimeImmutable $now = null ): self; // today|last_7_days|last_30_days|this_month
	public static function fromInput( ?string $preset, ?string $from, ?string $to, TimezoneService $tz, string $default = 'last_30_days' ): self;
	public function startDate(): string;            // 'Y-m-d' local, inclusive
	public function endDate(): string;              // 'Y-m-d' local, inclusive
	public function days(): array;                  // ['Y-m-d', ...] oldest first
	public function dayCount(): int;
	public function startUtc(): string;             // 'Y-m-d H:i:s' UTC, inclusive (start of first local day)
	public function endUtc(): string;               // 'Y-m-d H:i:s' UTC, EXCLUSIVE (start of the day after endDate)
	public function bounds(): array;                // [startUtc, endUtc] for ->where_range( $col, ...$period->bounds() )
	public function localDay( string $utcTimestamp ): ?string; // null when outside the period
}
final class Series {
	/** @return array<string,int> every day of $period => sum of $value over rows whose $timestamp (UTC) falls on that local day */
	public static function byDay( Period $period, iterable $rows, callable $timestamp, ?callable $value = null ): array;
}
```
Day start = `TimezoneService::parseWallTime( $date, '00:00:00' )`; when that wall time does not exist
(midnight DST gap, e.g. America/Sao_Paulo 2018-11-04) the day starts at the first valid instant, which is
what PHP's roll-forward of the same wall time yields; this is the single documented exception to "parse
wall times only through TimezoneService" and is covered by a test. Days are enumerated on date strings
(UTC calendar arithmetic), never by adding 86 400 s, so 23h/25h days are one day each. Invalid dates, end <
start, a span over `MAX_DAYS` or an unknown preset throw `InvalidArgumentException` (controllers map it to 422).
`this_month` is month-to-date (first of month … today). `byDay` ignores rows outside the period, treats
a null/unparseable timestamp as outside, and values are ints (cents).
`DashboardService::trends()` becomes two `Series::byDay` calls over `Period::preset('last_7_days')`; net receipts
keep the existing rule (completion = `data.paid_at` ?? `updated_at`; amount minus `data.amount_refunded`),
supplied as `$timestamp`/`$value` closures, with rows pre-filtered in SQL by `where_range('updated_at', …)`
widened only by the existing "paid_at ≤ updated_at" invariant.
Rejected: SQL `CONVERT_TZ`/`GROUP BY DATE()` (needs MySQL timezone tables, unavailable on many hosts, and
session-zone dependent); a `Period` that reads the timezone itself (hidden global; injected service keeps unit tests pure).

### D10 Example: rewriting an existing query
Before (`BookingController`, `Booking::filtered` + id-list search):
```php
Booking::filtered( $status, $search )->with( 'payment' )->paginate( $page );
```
After:
```php
Booking::query()
	->when( '' !== $status && 'all' !== $status, fn ( $q ) => $q->where( 'status', $status ) )
	->matching( $search )                      // scopeMatching: no-op on ''
	->with( 'payment' )
	->sort_by( $sort, $dir )
	->paginate( $page );
// BookingExport: the same builder, then ->chunk( 500, fn ( $bookings ) => ... )
```
`Booking::filtered()` is kept as a 3-line wrapper only if a caller outside this repo's tests needs it;
otherwise removed (callers: BookingController, BookingExport).

## API contract changes
None for REST. Internal PHP API only (listed above). `Booking::filtered/clientAggregates` removed or
reimplemented with identical results; `Booking::holdingSlot()` and `BookingType::offered()` keep working
through static forwarding.

## Risks / Trade-offs
- `__call` magic hides method existence from IDEs → mitigated by `@method` docblocks on the models that
  declare scopes and by keeping scopes few.
- Grouped count via sub-select is O(groups); fine for a solo business (thousands of rows).
- `chunk()` with OFFSET on a table being written during export can duplicate/skip a row; documented, acceptable
  for an admin export (rows are keyed by id; the export is a point-in-time convenience, not an audit).
- Day bucketing is in PHP over the period's rows (not SQL): O(rows in period).

## Resolved questions (lead, 2026-12-19)
- Q1: C8 adds real `paid_at` and `refunded_amount` columns to payments (migration + backfill + uninstall), so receipts filter/sort/sum in SQL.
- Q2: `this_month` is month-to-date.
- Q3: 366-day maximum confirmed.
- "Returning" = at least two `BookingStatus::APPROVED` bookings.

## Open questions (original wording)
1. Net receipts by completion date live in JSON (`data.paid_at`, `data.amount_refunded`); SQL filtering/sorting on them
   is impossible. C8 should decide whether to add `paid_at` and `refunded_amount` columns (migration + backfill + uninstall)
   so `where_range('paid_at')`, `sumBy('method','net')` and sorting work in SQL. C2 does not depend on it.
2. `this_month` as month-to-date vs whole month for the payments/dashboard period picker (V8 handoff only fixes "last 30 days incl. today").
3. Maximum period length (366 days chosen) — confirm.

## Implementation notes (deviations from the design above)
- `DashboardService::trends()` filters payments with `where( 'updated_at', '>=', start )` (no upper bound) rather than `where_range`: a later refund bumps `updated_at` past the period end while `paid_at` is still inside it; `Series::byDay` applies the exact upper bound.
- `Booking::clientAggregates()` is kept as a thin method (so `ClientService` is untouched) built on `scopeClients`; `confirmed_count` counts APPROVED.
- `Booking::filtered()` was removed; controller and export chain `status()->matching()` directly.
- `Model::describeRelation()` (public static) exposes relation metadata to the builder; `Model::sortable()` exposes `$sortable`.

## Known deviations from V8
None (backend building blocks only).
