## Why
The V8 screens (C3 dashboard, C5 services, C6 bookings, C7 clients, C8 payments) all need the same
list mechanics: optional filters, whitelisted sorting, business-local date bounds, search across
columns, totals for the *full* match before pagination, the same query reused for CSV export,
zero-filled day series, per-row counts and client aggregates (returning, no next booking).
Today each of these is hand-rolled: `Booking::clientAggregates()` is ~50 lines of interleaved raw
SQL and binding lists, `Booking::search()` round-trips ID lists, `DashboardService::trends()` does its
own day maths, and there is no grouped WHERE, so nothing can express `(a OR b OR c) AND status = x`.
Building those per screen would duplicate fragile code. This change adds the generic, Eloquent-like
building blocks once (C2 in `docs/redesign/V8-ROADMAP.md`) so later changes stay thin.

V8 references (requirements source, no UI in this change):
`design-concepts/coast-v8/CLAUDE-HANDOFF.md` ("Data gaps to resolve before release" – Calendar and
reporting, Lists and exports) and `README.md` (Bookings, Clients, Payments integration sections).

## What Changes
- `QueryBuilder`: model-scope forwarding (`Booking::query()->holdingSlot()`), `when()`, grouped
  conditions `where_group()`/`or_where_group()`, `search()`, `where_range()` (half-open `[from,to)`),
  `sort_by()` over a model `$sortable` whitelist, `order_by_nulls_last()`, `chunk()`,
  `with_count()`, `where_has()`/`where_doesnt_have()`, `sumBy()`, and grouped aggregates
  (`select_raw()` + `group_by()` + `having()`) whose `count()`/`paginate()` count groups.
- `Model`: static `__callStatic` forwarding to scopes, `$sortable` map, `with_count` aliases cast to int by the builder.
- New `Support\Period` (inclusive business-local dates → UTC bounds, day list, presets) and
  `Support\Series::byDay()` (zero-filled per-day sums).
- Refactor only where clearly simpler: `Booking::filtered/search/holdingSlot`, `BookingType::offered`
  become scopes; `Booking::clientAggregates` and `DashboardService::trends` use the new blocks.
  Public behaviour, API responses and existing tests are unchanged.

## Non-goals
- Screen endpoints, request params, new routes or UI (C3–C8).
- A `paid_at`/`refunded_amount` column on `sb_payments` (decided in C8; see design open questions).
- Repository pattern, a global-scope system, query macros, joins, soft deletes, a new DB abstraction.
- Streaming CSV output (the export keeps building a string; `chunk()` only bounds model memory).

## Impact
- PHP: `Core/QueryBuilder.php`, `App/Models/{Model,Booking,BookingType}.php`, `Support/Period.php`,
  `Support/Series.php`, `App/Services/{DashboardService,BookingExport}.php`,
  `App/Http/Controllers/BookingController.php` (one-line filter call), `ClientService` unchanged.
- UI: none. Migrations/uninstall: none (no schema, option or cron change).
- Tests: new `tests/Integration/QueryLayerTest.php`, `tests/Unit/PeriodTest.php`,
  `tests/Unit/SeriesTest.php`; existing QueryBuilder/Model/Dashboard/Clients/BookingExport/PolishQa
  tests must pass unchanged.
