# reporting-periods Specification

## Purpose

TBD - created by archiving change eloquent-query-layer. Update Purpose after archive.

## Requirements

### Requirement: Business-local periods map to UTC bounds
`Support\Period` SHALL represent inclusive business-local start and end dates, expose `startUtc()` (start of the first local day, inclusive) and
`endUtc()` (start of the day after the last, exclusive) in `Y-m-d H:i:s` UTC, derived through `TimezoneService` so 23h and 25h DST days and
extreme offsets are exact. If a day's midnight does not exist (DST gap at midnight) the day starts at the first valid instant.

#### Scenario: Plain day
- **WHEN** a period 2026-12-19..2026-12-19 is built in `America/New_York`
- **THEN** `startUtc()` is `2026-12-19 05:00:00` and `endUtc()` is `2026-12-20 05:00:00`

#### Scenario: Spring forward
- **WHEN** a period 2026-03-08..2026-03-08 is built in `America/New_York`
- **THEN** `startUtc()` is `2026-03-08 05:00:00`, `endUtc()` is `2026-03-09 04:00:00` and `dayCount()` is 1

#### Scenario: Fall back
- **WHEN** a period 2026-11-01..2026-11-01 is built in `America/New_York`
- **THEN** `startUtc()` is `2026-11-01 04:00:00` and `endUtc()` is `2026-11-02 05:00:00`

#### Scenario: Zone far ahead of UTC
- **WHEN** a period 2026-12-19..2026-12-19 is built in `Pacific/Kiritimati` (UTC+14)
- **THEN** `startUtc()` is `2026-12-18 10:00:00` and `endUtc()` is `2026-12-19 10:00:00`; in `Asia/Kathmandu` (UTC+5:45) `startUtc()` is `2026-12-18 18:15:00`

#### Scenario: Midnight does not exist
- **WHEN** a period starting 2018-11-04 is built in `America/Sao_Paulo` (clocks jump 00:00→01:00)
- **THEN** `startUtc()` is `2018-11-04 03:00:00`

#### Scenario: Single-day boundary rows
- **WHEN** rows stamped exactly `startUtc()` and exactly `endUtc()` are filtered with `where_range( 'ts', ...$period->bounds() )`
- **THEN** the first is included and the second is not

### Requirement: Periods list their local days
`days()` SHALL return every local date of the period, oldest first, with `dayCount()` entries, unaffected by DST; `localDay( $utc )` SHALL return the local date of a UTC timestamp or null outside the period.

#### Scenario: Across DST
- **WHEN** the period 2026-03-07..2026-03-10 is built in `America/New_York`
- **THEN** `days()` is the four dates and `localDay( '2026-03-09 03:30:00' )` is `2026-03-08`

#### Scenario: Late evening local
- **WHEN** `localDay( '2026-12-20 02:00:00' )` is asked in `America/New_York` for a period ending 2026-12-19
- **THEN** it returns `2026-12-19`

### Requirement: Presets and input validation
`Period::preset()` SHALL support `today`, `last_7_days` and `last_30_days` (each ending today, so including today), and `this_month` (first of the month through today), relative to the business-local "now".
`Period::between()` / `fromInput()` SHALL throw `InvalidArgumentException` for malformed or impossible dates, end before start, spans over 366 days and unknown presets; `fromInput` SHALL use the preset when given, else `from`/`to`, else the default preset.

#### Scenario: Last 30 days
- **WHEN** now is 2026-12-19 10:00 local
- **THEN** the period is 2026-11-20..2026-12-19 with 30 days

#### Scenario: Business-local today
- **WHEN** it is 2026-12-19 23:30 UTC and the business zone is `Asia/Kathmandu`
- **THEN** `today` is 2026-12-20

#### Scenario: Invalid input
- **WHEN** `between( '2026-02-30', '2026-03-01' )`, `between( '2026-03-02', '2026-03-01' )` or a 400-day span is requested
- **THEN** an `InvalidArgumentException` is thrown

#### Scenario: Default
- **WHEN** `fromInput( null, null, null, … )` is called
- **THEN** the result is `last_30_days`

### Requirement: Zero-filled day series
`Support\Series::byDay( $period, $rows, $timestamp, $value = null )` SHALL return an ordered `date => int` map containing every day of the period, summing `$value( $row )`
(default 1) per local day of `$timestamp( $row )` (UTC), ignoring rows outside the period or with an unparseable timestamp.

#### Scenario: Empty days are zero
- **WHEN** rows exist on 2 of 7 days
- **THEN** the result has 7 keys, the 5 other values are `0`

#### Scenario: Local day not UTC day
- **WHEN** a row at `2026-12-20 02:00:00` UTC is bucketed for `America/New_York`
- **THEN** it counts on 2026-12-19

#### Scenario: Net receipts
- **WHEN** a 5000 payment with 1000 refunded completed on day 3 and a 2000 payment on day 5
- **THEN** day 3 is `4000`, day 5 is `2000`, other days `0`, all integers

#### Scenario: Dashboard parity
- **WHEN** `DashboardService::summary()` runs after the refactor
- **THEN** `trends.bookings` and `trends.revenue` equal the pre-refactor results (existing DashboardTest passes unchanged)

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
