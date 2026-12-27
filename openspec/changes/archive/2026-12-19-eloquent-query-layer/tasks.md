## 1. Backend — Period & Series (no DB)
- [x] 1.1 `Support/Period.php`: `between`, `preset`, `fromInput`, accessors, `days`, `bounds`, `localDay`, validation, midnight-gap fallback
- [x] 1.2 `Support/Series.php::byDay`

## 2. Backend — QueryBuilder
- [x] 2.1 `__call` scope forwarding + `BadMethodCallException`; `Model::__callStatic`
- [x] 2.2 `when()`
- [x] 2.3 `where_group()` / `or_where_group()` (nested, bindings in SQL order, counted by `assertScoped`) and `search()`
- [x] 2.4 `where_range()`
- [x] 2.5 `$sortable` on Model, `sort_by()` (tie-break), `order_by_nulls_last()`
- [x] 2.6 `paginate()` counts a clone without limit/offset/order; grouped `count()`/`exists()` via sub-select
- [x] 2.7 `chunk()`
- [x] 2.8 `select_raw()` (select bindings first), `having()`, `sumBy()`
- [x] 2.9 `with_count()`, `where_has()`, `where_doesnt_have()` over `hasMany`; `with_count` aliases cast to int at hydration

## 3. Backend — adopt in existing code (surgical; behaviour unchanged)
- [x] 3.1 `Booking`: scopes `holdingSlot`, `status`, `matching`; `search()` delegates to `matching`; remove `filtered()` (update BookingController, BookingExport); `BookingType::scopeOffered`
- [x] 3.2 `BookingExport` uses `chunk()` over the same builder
- [x] 3.3 `DashboardService::trends()` uses `Period::preset('last_7_days')` + `Series::byDay`
- [x] 3.4 `Booking::scopeClients` replaces `clientAggregates` SQL; `ClientService` unchanged. Gate: if ClientsTest cannot pass unmodified, revert this task and note it for C7
- [x] 3.5 `@method` docblocks for scopes on `Booking`/`BookingType`; grep confirms no remaining callers of removed methods

## 4. Tests
- [x] 4.1 `tests/Unit/PeriodTest.php`: plain day, NY spring-forward and fall-back, Kiritimati, Kathmandu, Sao_Paulo midnight gap, days across DST, localDay, presets (fixed `now`), business-local today, invalid input, default
- [x] 4.2 `tests/Unit/SeriesTest.php`: zero fill, outside rows ignored, local vs UTC day, custom value (net receipts), bad timestamp
- [x] 4.3 `tests/Integration/QueryLayerTest.php`: scopes (chain/static/unknown), `when`, groups + search (leak, escaping, blank, unsafe column), `where_range` boundaries, `sort_by` (whitelist, hostile key, tie-break pages, direction), `order_by_nulls_last`, `paginate` totals (filtered, prior limit, grouped), `chunk` (sizes, order, stop, eager load), `with_count` (plain, constrained, JSON int, paginated), `where_has`/`where_doesnt_have`, `sumBy`, `select_raw` + `having` bindings order, having null, unsafe alias
- [x] 4.4 Model/scope tests for `matching`, `status`, `clients` (returning, no next booking); regression: QueryBuilderTest, ModelTest, ClientsTest, DashboardTest, BookingExportTest, PolishQaFindingsTest, SetupChecklistTest unchanged and green
- [x] 4.5 Query-count assertions: `with_count` list = 1 query; paginate = 2 queries

## 5. Verification
- [x] 5.1 `composer lint` (PHPCS + PHP 7.4 compat), `composer test`, `composer test:integration` all green
- [x] 5.2 `cd ui && npm run typecheck && npm run build && npm run lint:js && npx wp-scripts test-unit-js` green (no UI change expected) and Playwright smoke of Bookings/Clients/Dashboard unchanged
- [x] 5.3 Compare `GET /clients`, `/bookings`, `/dashboard` JSON before/after on seeded data (identical)
- [x] 5.4 Code review pass (injection surface: every identifier passes `assertIdentifier` or a whitelist; no raw SQL outside `QueryBuilder`)
- [x] 5.5 Visual comparison: N/A (no UI change); e2e suite (32 specs) green
- [x] 5.6 `openspec validate eloquent-query-layer --strict`
