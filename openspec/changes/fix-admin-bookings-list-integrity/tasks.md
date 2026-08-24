## 1. Backend query support

- [ ] 1.1 Add a `Booking::search(string $term)` (or similarly named) query-builder-returning
      scope that matches the bookings table's `name` column and the joined booking type's name
      against the search term. Verify with a unit/integration test covering both match cases.
- [ ] 1.2 Update `BookingController::index()` to read optional `status` and `search` query
      params from the request, apply `where('status', $status)` when present and the search
      scope when present, before pagination. Verify by reading the diff.
- [ ] 1.3 Add `Booking::countsByStatus(): array` returning a status-to-count map via a single
      `GROUP BY status` query, and include it in `DashboardController` or `BookingController::index()`'s
      response payload (whichever fits the existing response shape better) so the front end can
      render accurate tab counts without a second round trip per tab. Verify with a test.

## 2. Frontend wiring

- [ ] 2.1 Update `fetchData` in `ui/src/features/bookings/index.tsx` to include `status` and
      `search` in the query string, and add both to its `useEffect` dependency array alongside
      `currentPage`. Add a ~300ms debounce on the search input so it doesn't fire a request per
      keystroke.
- [ ] 2.2 Remove the client-side `results.filter(...)` (`:63-71`) now that the server does the
      filtering — render `results` directly.
- [ ] 2.3 Replace the client-side `tabsWithCounts` derivation (`:74-77`) with the counts
      returned by the backend (task 1.3).
- [ ] 2.4 Reset `currentPage` to 1 whenever `status` or `search` changes, so switching filters
      doesn't leave the user on a now-invalid page number.
- [ ] 2.5 Replace the unbounded page-button loop (`:196-215`) with a bounded control: always
      show the first and last page, the current page ± 2, and an ellipsis for any gap.

## 3. Tests

- [ ] 3.1 Add a PHP test for `BookingController::index()` (or `Booking::search`/`countsByStatus`
      directly) covering: search matches across multiple pages, status filter matches across
      multiple pages, counts are correct regardless of the current page. Verify: `composer
      test` passes.
- [ ] 3.2 Run the full suite: `composer test`.

## 4. Manual verification

- [ ] 4.1 Seed enough bookings to span multiple pages and multiple statuses; confirm searching
      for a client on a non-current page returns their booking, confirm status tab counts match
      a manual count, and confirm the pagination control stays compact.
