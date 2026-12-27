## 1. Implementation
- [x] 1.1 `Support/Csv::build( array $header, array $rows ): string` with BOM, quoting, formula guard
- [x] 1.2 Export query reusing the index filter/search (shared private helper, no duplicated filter logic), mapping to columns
- [x] 1.3 Route `GET /bookings/export` (admin), registered so it does not clash with `bookings/{id}`
- [x] 1.4 UI: Export CSV button on Bookings, passes current status + search, downloads via Blob
- [x] 1.5 Unit tests (Csv) and integration tests (auth, filter, search, columns, formula guard)
- [x] 1.6 Lint, PHP + UI checks green
