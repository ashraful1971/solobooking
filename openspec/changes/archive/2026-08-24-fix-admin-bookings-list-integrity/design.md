## Context

`BookingController::index()` currently calls `Booking::query()->paginate($page)` with no other
constraint (`classes/App/Http/Controllers/BookingController.php:34-44`). `QueryBuilder` already
supports `where()`, `where_in()`, and a `LIKE`-style match is available via `where('column',
'LIKE', $value)` (`classes/Core/QueryBuilder.php:720-723`, though see the `guard-webhook-booking-concurrency`
and unrelated audit notes on a `LIKE`-escaping bug in that method — this change should route
around it or fix the specific usage needed here, not depend on the broken general case). The
front end's `useForm` hook (`ui/src/hooks/useForm.ts`) already supports arbitrary query params
via its `get()` call signature (`get('bookings?page=...')`), so adding `status`/`search`
params is additive on both sides.

## Goals / Non-Goals

**Goals:**
- Search, filter, and counts all reflect the true dataset.
- Pagination stays usable regardless of scale.

**Non-Goals:**
- Not adding new filter dimensions beyond status and the existing name/service search (e.g. no
  date-range filter) — that's a feature addition beyond fixing the current misleading behavior.
- Not changing the Bookings list's visual design beyond the pagination control itself.

## Decisions

**Decision: add `status` and `search` as query parameters on the existing `GET /bookings`
endpoint**, rather than a new endpoint. `Booking::query()->where('status', $status)` covers the
filter; `search` needs to match against both the bookings table's own `name` column and the
joined booking type's name — implement as a small `Booking::search()` static scope method
(matching the project's documented convention of "complex reusable queries live as static scope
methods on the Model") that applies `where('name', 'LIKE', "%{$term}%")` OR'd with a join-based
match on booking type name, using `QueryBuilder`'s existing `LIKE` support directly rather than
routing through the buggy general-purpose path if it doesn't fit this specific need cleanly.

**Decision: add a small, separate status-count aggregate** (e.g. `Booking::countsByStatus():
array<string,int>`, a `GROUP BY status` query) called once alongside the paginated fetch,
rather than trying to derive counts from paginated results. This keeps the counts correct
regardless of which page or filter is currently active, and is a cheap single query.

**Decision: bound the pagination control to first page, last page, current page ± 2, with an
ellipsis for gaps** — a standard, well-understood pattern requiring no new dependency, and a
small, self-contained change to the existing render loop in `bookings/index.tsx:196-215`.

## Risks / Trade-offs

- [Risk] The `search` scope needs a join to the booking types table to match service name,
  adding query complexity. → Mitigation: reuse the join pattern already established in
  `DashboardController`'s hand-written queries rather than inventing a new one.
- [Risk] Changing `fetchData` to depend on `search`/`filter` in addition to `currentPage` needs
  a debounce on the search input to avoid firing a request per keystroke. → Mitigation: task
  list includes adding a debounce (e.g. 300ms) to the search input's fetch trigger.
