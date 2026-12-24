## Why

The Clients screen is the plugin's directory of customers, derived from bookings. V8 turns it into
a master-detail screen: a sortable, filterable directory (All / Returning / No next booking) next
to a client profile with copy-able contact details, recent and full booking history, a link into
each appointment, **Book again**, and a CSV export of everything that matches
(docs/redesign/V8-AUDIT.md §6). Today the screen is search-only with a fixed "most recent first"
order, 10 per page, a plain drawer, and no export; the server cannot filter or sort groups before
pagination, cannot say who is "returning", and offers no client export.

## What Changes

- **Server**: `GET clients` gains `per_page` (cap 100), `filter` (`all|returning|unbooked`), `sort`
  (`name|count|last|next|paid`) + `direction`, all applied in SQL before `LIMIT`, and returns
  unfiltered `meta` (`clients`, `returning`, `today`). Default order = nearest upcoming booking
  first, clients without one last. New `GET clients/export` (same query, no page, CSV through
  `Support\Csv`, admin only) and `GET clients/profile?email=` (aggregates, full history newest first,
  `rebook_booking_type_id`). `GET clients/bookings` is replaced by `clients/profile`.
- **Model layer (C2 scopes)**: `Booking::scopeClientDirectory` (search + filter + sort in one scope
  shared by list and export), `scopeReturning`, `scopeWithoutNextBooking`, `Booking::CLIENT_SORTABLE`,
  two extra aggregates in `scopeClients` (`first_booking`, `client_name` of the newest record) and
  digit-only phone search. `Booking::clientAggregates` / `forClient` are removed.
- **UI** (`ui/src/features/clients/`): V8 header (page mark, live summary, **Export CSV**,
  **New booking**), directory panel (filter tabs, search, sortable column headings with direction
  indicators, 7 rows per page, pager, skeleton / empty / no-results / error states), client profile
  panel (coastal banner, portrait, "Client since" line, copy rows for email and phone, three most
  useful bookings, **View all** history dialog with total paid and actual payments shown apart from
  prices, **Book again**), responsive column reductions down to 375 px and the V8 motion.
- **Shared components** (small amendments to the C1 inventory, see design D8): `Avatar` size `xl`,
  `CopyField` `row` variant. Everything else reuses C1 components; opening an appointment and the
  booking form reuse the C6 shared booking-editor module.
- Existing `tests/Integration/ClientsTest.php` and `tests/e2e/admin-clients.spec.ts` are updated and
  extended.

## Non-goals

- Storing clients (no table, no migration): clients stay derived from bookings (spec `admin-clients`).
- Client notes/tags, merging duplicate emails, editing a client's contact details, deleting clients
  (privacy tooling already exists in `privacy-compliance`).
- A functional/normalised email index (measured in the verification group; added only if the
  performance gate fails).
- Persisting filter/sort/search in the URL or user meta (V8 keeps them in page state).
- Jumping to the page that contains a newly booked client (V8 does; see Known deviations).
- Plugin top bar, layout preferences, tokens, fonts: owned by C1.

## Impact

- **PHP**: `routes/api.php` (+2 routes, −1), `ClientController`, `ClientService`, new
  `ClientExport`, new `Http/Requests/ClientListRequest`, `Booking` model scopes/consts. No new
  dependencies.
- **UI**: rewrite of `features/clients/**`; `components/atoms/Avatar` (`xl`),
  `components/molecules/CopyField` (`row` variant); `types/api.ts` (`Client`, `ClientProfile`);
  consumes `@/shared/booking-editor` (C6).
- **Tests**: PHP integration (`ClientsTest` extended, new `ClientsExportTest`), Jest (`lib/`), Playwright
  (`admin-clients.spec.ts` rewritten), visual pairs `clients`, `clients-history`, `clients-rebooking`.
- **Migrations / uninstall**: none (no schema, option, transient or cron change).

## V8 reference implemented

`clients.html`, `clients.js`, `clients.css`, `clients.png`, `client-history.png`,
`client-rebooking.png`. `clients-topbar.png` (plugin top bar variant) is **not built** (roadmap D5).

## Depends on

- **C1 `v8-design-system`** (components, tokens, `PageLayout`, `Dialog`, portal, motion) and
  **C2 `eloquent-query-layer`** (archived 2026-12-19; `scopeClients`, `select_raw`, `having`, `order_by_nulls_last`, `chunk`).
- **C6 `v8-bookings`**, which was being authored in parallel and was not present in
  `openspec/changes/` when this change was written. **Assumption**: C6 moves the booking editor to
  `ui/src/shared/booking-editor/` exporting
  `BookingDrawer({ booking, onClose })` and
  `NewBookingDrawer({ prefill?: { name; email; phone?; booking_type_id? }, onClose, onCreated?(booking) })`,
  where `NewBookingDrawer` ignores a `booking_type_id` that is not an active service and never takes
  notes from `prefill`. If the delivered signatures differ, tasks 2.1 and 2.9 adapt the call sites;
  if `onCreated` is missing, task 2.9 adds it to the shared module (additive).
