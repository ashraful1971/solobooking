## Why

The admin Bookings list fetches one page of results (`get('bookings?page=${currentPage}')`,
`ui/src/features/bookings/index.tsx:56`) and then filters that single page client-side by
search text and status tab (`:63-71`), with the status-tab counts also computed from that same
single page (`:74-77`). The moment there is more than one page of bookings, this is actively
misleading: searching for a client on page 3 while viewing page 1 returns "No bookings found"
even though the booking exists, and a status tab like "Pending (2)" reflects only the current
page, not the true count. Separately, the pagination control renders one button per page with
no upper bound (`:196-215`) — at any real scale (hundreds of bookings) this produces dozens of
buttons in a single row. `BookingController::index()` (`classes/App/Http/Controllers/BookingController.php:34-44`)
only supports `page`, with no status filter or search parameter, so this isn't purely a
front-end bug — the backend needs to support server-side filtering for the front end to use it
correctly.

## What Changes

- `BookingController::index()` accepts optional `status` and `search` (matching customer name
  or booking type) query parameters and applies them server-side, alongside the existing
  pagination.
- The admin Bookings screen sends the active status tab and search text to the server on every
  fetch, instead of filtering the current page's results in the browser.
- Status tab counts are fetched from the server (a small aggregate query, not derived from the
  current page), so they reflect the true count across all pages.
- The pagination control is bounded to a reasonable window of page numbers (e.g. first/last plus
  a few around the current page, with an ellipsis) instead of rendering one button per page
  unconditionally.

## Capabilities

### New Capabilities
- `admin-bookings`: the admin Bookings list's search, filter, and pagination contract — that
  they operate on the full dataset, not just the currently-loaded page.

## Impact

- `classes/App/Http/Controllers/BookingController.php` (`index`)
- `classes/App/Models/Booking.php` (query scope for status/search filtering, and a status-count
  aggregate)
- `ui/src/features/bookings/index.tsx`
