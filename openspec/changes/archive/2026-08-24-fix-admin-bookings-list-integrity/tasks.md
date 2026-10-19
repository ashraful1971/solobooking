## 1. Backend query support

- [x] 1.1 Add a `Booking::search(string $term)` (or similarly named) query-builder-returning
      scope that matches the bookings table's `name` column and the joined booking type's name
      against the search term. Verify with a unit/integration test covering both match cases.
      Implemented as `Booking::search()` returning matching IDs directly (hand-written SQL with
      `$wpdb->esc_like()`, bypassing `QueryBuilder`'s buggy `LIKE` path per design.md), consumed
      via `where_in('id', $ids)`.
- [x] 1.2 Update `BookingController::index()` to read optional `status` and `search` query
      params from the request, apply `where('status', $status)` when present and the search
      scope when present, before pagination. Verify by reading the diff.
- [x] 1.3 Add `Booking::countsByStatus(): array` returning a status-to-count map via a single
      `GROUP BY status` query, and include it in `DashboardController` or `BookingController::index()`'s
      response payload (whichever fits the existing response shape better) so the front end can
      render accurate tab counts without a second round trip per tab. Verify with a test. Nested
      under `data.counts` in `BookingController::index()`'s response (matches full dataset,
      independent of the current search/status filter, consistent with the spec).

## 2. Frontend wiring

- [x] 2.1 Update `fetchData` in `ui/src/features/bookings/index.tsx` to include `status` and
      `search` in the query string, and add both to its `useEffect` dependency array alongside
      `currentPage`. Add a ~300ms debounce on the search input so it doesn't fire a request per
      keystroke.
- [x] 2.2 Remove the client-side `results.filter(...)` (`:63-71`) now that the server does the
      filtering — render `results` directly.
- [x] 2.3 Replace the client-side `tabsWithCounts` derivation (`:74-77`) with the counts
      returned by the backend (task 1.3).
- [x] 2.4 Reset `currentPage` to 1 whenever `status` or `search` changes, so switching filters
      doesn't leave the user on a now-invalid page number. (Already done on the `search` input's
      and status tab's `onChange` handlers; unaffected by adding the debounce.)
- [x] 2.5 Replace the unbounded page-button loop (`:196-215`) with a bounded control: always
      show the first and last page, the current page ± 2, and an ellipsis for any gap.

## 3. Tests

- [~] 3.1-3.2 Skipped: requires a live DB/WordPress runtime to exercise `Booking::search()` /
      `countsByStatus()` against real rows. No WP integration test harness exists in this repo
      (see `fix-cash-payment-flow`'s tasks.md for the same decision, made once with the user and
      applied across all 13 proposals). Verified instead with `php -l`, `composer test` (49/49
      existing tests still pass), `phpcs` (0 errors), and `tsc --noEmit` / `npm run build`
      (clean) on the changed files.

## 4. Manual verification

- [~] 4.1 Skipped: requires seeding a live WordPress database with multi-page booking data,
      not available in this environment. Left for manual QA before release.
