## ADDED Requirements

### Requirement: Callers may lift the span cap for data-bounded periods
`Period::between( $start, $end, $tz, ?int $maxDays = null )` SHALL apply `MAX_DAYS` when `$maxDays` is null and the given limit otherwise, so an "all time" report bounded by existing data is not truncated while user-supplied ranges stay capped.

#### Scenario: Default cap
- **WHEN** `between` is called with a 400-day span and no limit
- **THEN** an `InvalidArgumentException` is thrown

#### Scenario: Lifted cap
- **WHEN** `between` is called with a 900-day span and `$maxDays` 5000
- **THEN** the period has 900 days

### Requirement: Day series fold into buckets
`Support\Series::buckets( array $byDay, int $maxBuckets = 16 )` SHALL fold a zero-filled day map into consecutive buckets of `ceil( days / maxBuckets )` days and return `step` and buckets `{ start, end, amount }` that cover every day once; the last bucket may be shorter and the amounts sum to the series total.

#### Scenario: Thirty days
- **WHEN** a 30-day map is folded with the default maximum
- **THEN** `step` is 2 and there are 15 two-day buckets

#### Scenario: Short and uneven
- **WHEN** 5 days are folded, then 35 days
- **THEN** the first gives 5 one-day buckets and the second gives 12 buckets of 3 days, the last holding only 2 days

#### Scenario: Sum preserved
- **WHEN** any series is folded
- **THEN** the bucket amounts sum to the series total

### Requirement: Business-local conversion of stored UTC times
`TimezoneService::utcToLocal( string $utc, string $format = 'Y-m-d H:i:s' )` SHALL return the business-zone rendering of a UTC `Y-m-d H:i:s` string, or null when it cannot be parsed.

#### Scenario: Winter and summer
- **WHEN** `2026-12-20 02:00:00` and `2026-07-20 02:00:00` are converted for `America/New_York`
- **THEN** the results are `2026-12-19 21:00:00` and `2026-07-19 22:00:00`

#### Scenario: Garbage
- **WHEN** `not a date` is converted
- **THEN** the result is null
