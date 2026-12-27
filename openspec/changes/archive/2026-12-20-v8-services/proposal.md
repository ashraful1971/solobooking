## Why

The Services screen is the first V8 page whose data model and server API both have to move
(docs/redesign/V8-AUDIT.md §4). Today it is a card grid over `GET booking_types`, which is a bare
`paginate()`: unordered, 10 per page, no search or visibility filter, no per-service booking count
and no catalogue totals, so the UI loops every page just to know how many services exist
(`useAllBookingTypes`) and cannot tell which services may be deleted. V8 replaces the grid with a
master–detail catalogue (tabs, search, selected-service panel with "Time on calendar" and deposit
maths, editor dialog, duplicate-as-draft, hide vs delete, client preview) that needs all of that
from the server, plus a stable per-service tile colour that survives renaming, sorting and
filtering.

It is also the first consumer of the C1 design system and the C2 query layer on a real screen, so
it fixes how a feature page is built on them (feature folder, `lib/` pure logic, scopes instead of
raw queries) before C6–C9 copy the pattern.

## What Changes

- **Backend**: `GET booking_types` gains `status`, `search`, `sort`/`direction`, `per_page` (≤100)
  and returns `bookings_count` per row, `counts {all, active, hidden}` for the whole catalogue and
  a small `context` (default buffer, owner name). Filters, search and ordering are model scopes
  applied before pagination. `DELETE` reports `archived`. Service names are capped at 255
  characters. A persisted `tile_color` is assigned once on create (migration + backfill).
- **Services screen** rebuilt to `services.html`: `PageLayout` header with the services mark,
  "N active · M hidden" summary, Client preview and New service; list panel (All / Active /
  Hidden tabs, search, rows with letter tile, duration, price or Free, active switch, "…" menu);
  details panel (coastal banner, status badge, description, Time on calendar bar, price / deposit
  / remaining balance, Edit service, Duplicate); empty, no-match, loading and error states.
- **Edit service dialog** replaces `BookingTypeModal` (same fields and validation rules, V8
  layout, live estimate line). **Duplicate** opens it as an inactive draft. **Delete** only for
  services without bookings, behind a confirm dialog; booked services are hidden instead.
- **Client preview dialog**: the active services as the visitor form lists them, read-only.
- New shared atom `CoastalBanner` (the panel artwork band that Clients and Payments reuse).
- **Removed**: `BookingTypeCard`, `BookingTypeModal`, the card grid and its skeleton.
- V8 files implemented: `services.html`, `services.js`, `catalog.js`, `services.css`,
  screenshots `services.png`, `service-editor.png`, `client-preview.png`; `services-topbar.png` is
  the plugin-top-bar variant and is not built (roadmap D5).

## Non-goals

- Plugin top bar variant (D5), the concept's shell/`sessionStorage` fixtures, fake saves.
- Guided setup return bar and `?step=service` flow (C4); the booking-page manager (C4).
- Column sorting UI, drag-to-reorder, categories, per-service availability, images — V8 has none.
- Visitor form restyle and the public `all_booking_types` payload shape (C10).
- A server-side "hide/show" endpoint: hiding is `PUT booking_types/{id}` with `active`.
- Changing archive semantics: the server still archives (sets `active = 0`) a service that has any
  booking, in any status; "hidden" and "archived" are the same state.

## Impact

- **PHP**: `BookingTypeController` (index, destroy), `BookingTypeService` (create assigns the tile
  colour, delete returns the outcome), `BookingTypeRequest` (name ≤ 255), new
  `BookingTypeListRequest`, `Models\BookingType` (scopes `status`, `matching`, `$sortable`,
  `counts()`, fillable `tile_color`), new `Support\TileColor`, new migration
  `AddServiceTileColor` (registered at the end of `with_migrations`).
- **UI**: `ui/src/features/booking-types/**` rewritten (`index.tsx`, `api.ts`, `components/`,
  `lib/`), `ui/src/components/atoms/CoastalBanner.tsx`, additive `open`/`onOpenChange` on
  `ConfirmDialog` if C1 shipped it trigger-only, four tile-colour token pairs in
  `design-system/tokens.css`, `lib/money.ts` (`remainingCents`), `lib/queryKeys.ts` unchanged,
  `types/api.ts` (`BookingType`, list envelope), `hooks/useBookingTypes.ts` (still works).
- **Tests**: PHP integration (list endpoint, counts, delete outcome, tile colour, migration), PHP
  unit (`TileColor`), Jest (`lib/*`), Playwright (`admin-services.spec.ts` rewritten, one new
  responsive/a11y spec), visual pairs added to `tests/visual/pairs.ts`.
- **Migrations / uninstall**: one additive nullable column `sb_booking_types.tile_color`
  (idempotent `up()`, `down()` drops it). Uninstall already drops the table; nothing to add.

Depends on: C1 `v8-design-system` (components, tokens, `PageLayout`, `Dialog`, `Menu`, harness),
C2 `eloquent-query-layer` (scopes, `when`, `search`, `sort_by`, `with_count`, `paginate`).
