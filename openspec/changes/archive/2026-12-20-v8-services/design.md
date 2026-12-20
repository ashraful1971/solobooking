## Context

Current state (audited 2026-12-19):

- `GET booking_types` = `BookingType::query()->paginate($page)` (limit 10, unordered, no count
  or search). `useAllBookingTypes` loops every page to resolve service names for other screens.
- `BookingTypeService::delete()` archives (sets `active = 0`) when *any* booking references the
  type (`Booking::query()->where('booking_type_id', $id)->exists()`, every status — the FK would
  refuse the delete otherwise) and returns `true`; the controller only encodes that in the message.
- `BookingType` already has `bookings()` (`hasMany`), `scopeOffered`, `$casts`, `$fillable`.
  `buffer_time = 0` means "use the global `buffer_after` option" (`SlotService::bufferMinutes`).
- Money is integer cents; `ui/src/lib/money.ts` has `parseMoneyInput`, `depositCents`,
  `formatMoney`; `formatDuration` lives in `lib/format.ts`.
- The page is a card grid (`BookingTypeCard`, 188 lines; `BookingTypeModal`, 326 lines) with a
  hand-rolled overlay, 303-style inline styles and its own deposit segmented control.
- V8 source of truth: `services.js` (behaviour, copy), `catalog.js` (tile colour, deposit and
  duration helpers), `services.css` (geometry, breakpoints, motion), PNGs `services.png`,
  `service-editor.png`, `client-preview.png`.

## Goals / Non-Goals

**Goals:** match V8 visually and behaviourally on the real data; keep every server rule (money
validation, Stripe minimum, archive-on-booked, slot-cache flush); express list queries as model
scopes; build the page the way C6–C9 will (feature folder, pure `lib/`, design-system components).

**Non-Goals:** see proposal.

## Decisions

### D1. Tile colour is persisted server-side (`tile_color`), assigned once on create

V8 requires: a stable colour per service independent of sorting/filtering/pagination, rename keeps
it, and a new service prefers a colour not already used by another service with the same initial.

*Chosen:* nullable `varchar(16)` column `sb_booking_types.tile_color` holding one of
`peach|lilac|aqua|honey|blue|rose|mint|orchid`. `Support\TileColor::pick( int $id, string $name,
array $others )` (pure, PHP unit tested) reproduces `catalog.js`: start at `(id - 1) % 8`, rotate
the palette, take the first colour not used by `$others` (services with the same upper-cased first
grapheme), else the start colour. `BookingTypeService::create()` inserts the row then writes the
colour (one `update`); `update()` never touches it (rename keeps it; `tile_color` is not accepted
from requests). The migration backfills existing rows in id order with the same function.
The UI never computes a colour from other rows: `tileColorOf(service)` = `service.tile_color` when
it is in the palette, else `PALETTE[(id - 1) % 8]` (rows written before the migration ran, or the
write between insert and update). A duplicate gets its own colour on create.

*Rejected:* **derive from id only** (`PALETTE[(id-1)%8]`, no migration). Simple and stable, but it
cannot honour "prefer a colour unused by that initial": Duplicate (same initial by definition)
gets the next id, and ids 1 and 9 collide whenever ids are not consecutive (after deletions). Also
cannot be fixed later without a persisted value. **Derive in the UI from the whole catalogue**
(order-dependent: renaming a service's initial, deleting a row, or paging would recolour other
rows — violates "rename keeps colour"). **User-chosen colour** (new UI V8 does not have).
Cost accepted: one additive nullable column, a backfill, and `tile_color` on the public
`all_booking_types` payload (cosmetic, non-sensitive).

### D2. Filtering, search, ordering and totals are server-side, before pagination

`GET booking_types` applies `status`, `search`, `sort` in SQL; `total` is the filtered match;
`counts` is always the whole catalogue (independent of `status`/`search`) so the header summary
"N active · M hidden" and the empty-state choice (no services vs no matches) never depend on the
current tab. `bookings_count` per row comes from `with_count('bookings')` (one correlated
sub-select, not N+1). All of it is scopes on `BookingType` + C2 builder methods — no raw SQL.
*Rejected:* load everything and filter in the browser (the very pattern the audit removes; breaks
at >100 services and duplicates server rules); a separate `GET booking_types/counts` (extra
round-trip, can disagree with the page it describes); a `has_bookings` boolean (V8 handoff allows
it, but a count costs the same and lets copy/analytics grow without another contract change).

### D3. Default buffer and owner name ride in the list response (`context`)

The "Time on calendar" bar and the editor estimate need the *effective* buffer
(`buffer_time > 0 ? buffer_time : default buffer_after`), and the client preview shows "with
{first name}". Both are single scalars the screen needs on every load; `GET options` is a
different feature's endpoint (features must not import each other, and it returns every setting).
`context: { default_buffer: int, owner_name: string }` is computed by `BookingTypeService::listContext()`
(`SlotService::defaultBufferMinutes()`, `Option::get('name')`). The UI mirrors
`SlotService::bufferMinutes` in `lib/pricing.ts` (Jest-tested) and refetches on mutation/focus.
*Rejected:* adding them to the localized admin config (stale until reload after the owner edits
Settings); reading `useSettings()` from the settings feature (cross-feature import).

### D4. Selection is local UI state keyed by service id

`selectedId` lives in `index.tsx`; the selected record is `results.find(id) ?? results[0]`, so a
filter change, search, delete or refetch never leaves a dangling selection and row order never
matters (V8: "selection by id"). Not in the URL (V8 has no deep link; C4's `?step=service` is
separate). After a save the saved id becomes the selection; if the saved row no longer matches the
current tab/search (`matchesFilters`, pure) the filters reset to All + empty search first (V8).

### D5. The active switch is not optimistic

Every switch change is `PUT booking_types/{id}` and revalidates the whole record server-side
(Stripe minimum, deposit ≤ price), so it can legitimately fail on an old service. The switch shows
a busy/disabled state until the response; on failure it stays where it was and an error toast
carries the server message. The row follows the refetch (it leaves the Active tab when hidden,
V8 behaviour). *Rejected:* optimistic flip + rollback (a flash of wrong state for a
payment-relevant visibility change; roadmap rule 4: the server decides).

### D6. Editor = pure draft logic + presentational dialog

`lib/draft.ts` owns the form: `toDraft(record | null, mode)`, `draftToPayload(draft)`,
`validateDraft(draft)`, `estimate(draft, defaultBuffer)`; the dialog only renders it (so the
validation matrix is Jest-tested without React). Money fields stay **text inputs**
(`inputmode="decimal"`) parsed by `parseMoneyInput` — required by the existing `booking-types`
spec ("1e400", "abc", "99999999" show an inline error and block saving); V8's `type=number` cannot
express that. Deposit rules: price 0 ⇒ deposit forced to None; percent = integer 1–100; fixed =
0.01…price; payload for "None" is `deposit_type: 'fixed', deposit_amount: 0` (the DB default),
and a stored `(fixed, 0)` loads as None. Duration/buffer selects use V8's lists and always include
the record's current value so an older, unlisted value is never silently changed.
Buffer option 0 is labelled **None** when the default buffer is 0 and **Default (N min)** when it
is not — selecting "None" with a global buffer would otherwise lie (`bufferMinutes` falls back).
*Rejected:* keeping `BookingTypeModal`'s segmented deposit buttons (V8 is a select); `type=number`.

### D7. Duplicate is client-only

Duplicate opens the editor in `duplicate` mode: name = `<name> (copy)` (base truncated so the
whole fits 255), description/duration/price/buffer/deposit copied, `active: false`, no id, no
booking count, no tile colour; the name text is selected. It saves through the normal
`POST booking_types`. No new endpoint. *Rejected:* `POST booking_types/{id}/duplicate`
(server copy cannot be reviewed by the owner and V8 shows the editor first).

### D8. Hide vs delete follows the server's archive rule and reports the outcome

UI: the row menu offers **Delete service** only when `bookings_count === 0`; booked services can
only be hidden (switch or menu). The server stays authoritative (a booking may arrive after the
list loaded): `DELETE` returns `data: { archived: bool }`. `archived: true` ⇒ toast with the server
message ("Service archived — it has existing bookings."), the row stays (now Hidden); `false` ⇒
"Service deleted", row removed. Confirm copy (V8): "Delete service?" / "“{name}” will be removed
from your service list. This can’t be undone." *Rejected:* parsing the message string for the
outcome (i18n-fragile).

### D9. Client preview reads the admin list, in public order

The preview must show "the active services as the visitor form lists them" without availability or
checkout requests. It calls `GET booking_types?status=active&sort=created&direction=asc&per_page=100`
— the same set (`active = 1`) and order (id ascending) as `all_booking_types` — and renders them
read-only. *Rejected:* the public `all_booking_types` endpoint (unauthenticated, rate limited
60/min, and C10 reshapes its payload); reusing the already loaded list (it is filtered/paged/ordered
for the screen, and may be stale versus a just-toggled service). Limit: >100 active services shows
the first 100 (the visitor form has no cap; a solo business never reaches it — noted, not engineered).

### D10. New shared atom `CoastalBanner`; screen-specific pieces stay in the feature

The 128–148px artwork band with an overlaid badge also appears on Clients and Payments
(`clients.css`, `payments.css`), so it is added to C1's inventory as an atom:
`CoastalBanner { children?, className }` — warm `--sb-color-sand` background, `coast.webp`
(PNG fallback) `right center / cover`, inset bottom hairline; heights come from the caller's
className (the page owns its responsive heights). `ServiceTile`, `TimeOnCalendar`,
`ServiceRow` are Services-only and live in the feature. `ConfirmDialog` is used controlled
(`open`/`onOpenChange` added additively if C1 shipped it trigger-only) because the delete action
starts from a menu item, not a trigger inside the dialog.

### D11. The list is a `<ul>` with a CSS-grid row, not `DataTable`

A row holds three independent controls (pick button, switch, menu button) on a shared 5-column
grid with subgrid for the pick button (V8); `DataTable/DataRow` assumes a row-level click target.
Column labels are decorative (`aria-hidden`, as V8) because each control carries its own name.

### D12. Row menu items

Edit service · Duplicate · Hide service / Show service · Delete service (only when
`bookings_count === 0`), via the C1 `Menu` molecule (arrow keys, Esc returns focus to the
trigger, closes on scroll/resize). V8's menu omits Hide/Show for unbooked services and Show for
hidden booked ones (the switch covers it); the lead's brief makes Hide/Show always available.
"Preview as client" is not in V8's `services.js` menu (only the header button) — not added.

## API contract changes

### `GET /wp-json/solo-booking/v1/booking_types` (admin; `manage_options` + nonce, unchanged auth)

| Param | Type / validation | Default | Behaviour |
|---|---|---|---|
| `page` | int ≥ 1; invalid → 1 | 1 | |
| `per_page` | int; clamped to 1…100; invalid → default | 10 (unchanged for existing callers) | Services screen sends 100 |
| `status` | `all` \| `active` \| `hidden`; else **422** | `all` | `active` = `active = 1`; `hidden` = `active = 0` (includes archived) |
| `search` | string, trimmed, ≤ 100 chars (longer → 422); blank = no filter | — | `name LIKE %term%`, `%`/`_` escaped (`QueryBuilder::like`) |
| `sort` | whitelist `created` (maps to `id`); unknown ignored | `created` | `BookingType::$sortable = ['created' => 'id']` |
| `direction` | `asc` \| `desc` (else `asc`) | `asc` | Services screen sends `desc` (newest first, V8) |

Response `data` (extends the existing paginate envelope):

```jsonc
{
  "results": [{
    "id": 3, "name": "Web design consultation", "description": "…"|null,
    "price": 15000, "duration": 60, "buffer_time": 15,
    "deposit_type": "fixed", "deposit_amount": 5000,      // ints; fixed = cents, percent = 0-100
    "active": true,
    "tile_color": "aqua"|null,                              // NEW; one of the 8 palette names
    "bookings_count": 12,                                   // NEW; int; ALL statuses (= delete rule)
    "created_at": "…", "updated_at": "…"
  }],
  "count": 5, "total": 5, "limit": 100, "current_page": 1, "has_more": false,
  "counts":  { "all": 5, "active": 4, "hidden": 1 },        // NEW; whole catalogue, ignores status/search
  "context": { "default_buffer": 0, "owner_name": "Maya Bennett" }   // NEW; ints/strings
}
```

`total` = rows matching `status` + `search` (before LIMIT); stable ordering (`id` tie-break from
`sort_by`) so pages never repeat or skip.

### Other endpoints

- `POST /booking_types`, `PUT /booking_types/{id}`: body unchanged (`tile_color`, `bookings_count`
  are ignored if sent — not in the request rules). `name` gains `max:255` (422
  "Name must be at most 255 characters."-style message from `Validation`). Response `data` now
  includes `tile_color` (POST: assigned; PUT: unchanged). `bookings_count` is **not** on these
  responses (the UI refetches the list).
- `DELETE /booking_types/{id}`: `data` changes from `[]` to `{ "archived": bool }`; message
  unchanged. 404 for unknown id (unchanged).
- `GET /booking_types/{id}`, `GET /all_booking_types`: unchanged apart from the extra
  `tile_color` attribute.

## Data flow and query keys

Keys (all under `queryKeys.bookingTypes = ['booking-types']`):

| Key | Used by |
|---|---|
| `['booking-types','list',{status,search,page,perPage,sort,direction}]` | Services page (`keepPreviousData` while typing/switching tabs) |
| `['booking-types','preview']` | Client preview dialog (`staleTime: 0`, refetch on open) |
| `['booking-types','all']` | `useAllBookingTypes` (other screens, unchanged) |

| Mutation | On success invalidates |
|---|---|
| create / update / toggle (`useSaveBookingType`, `useToggleBookingType`) | `bookingTypes` (prefix: list, preview, all), `bookings` (embeds the type name), `dashboard` (setup `has_service`, counts), `slots` (offered services change) |
| delete (`useDeleteBookingType`) | same set |

Search is debounced 250 ms (`useDebouncedValue`) before it enters the key; the input stays
controlled and instantly responsive. Tab/search change resets `page` to 1. A failed list refetch
with data on screen keeps the data and shows an error toast; a failed first load shows `ErrorState`.

## Component tree

```
features/booking-types/index.tsx            page: filters, selection, dialog state, focus return
├─ layout/PageLayout                         tile=<PageMark name="services">, summary="N active · M hidden",
│                                            actions=[Button secondary+eye "Client preview", Button primary+plus "New service"],
│                                            preferenceRows = coastal, reduce_motion
├─ atoms/Panel (list)
│  ├─ molecules/FilterTabs "Filter services"  All services · Active · Hidden
│  ├─ molecules/SearchField "Search services"
│  ├─ components/ServiceList.tsx              labels row + <ul>
│  │  └─ components/ServiceRow.tsx            ServiceTile · pick button (name, meta, duration, price) ·
│  │                                          atoms/Switch "Active: {name}" · molecules/Menu + atoms/IconButton "…"
│  └─ molecules/{LoadingState, ErrorState, EmptyState, NoResults}, molecules/Pagination (only lastPage > 1)
├─ atoms/Panel (details) components/ServiceDetails.tsx
│  ├─ atoms/CoastalBanner + atoms/Badge (Active | Hidden)
│  ├─ h2 (editorial), description, components/TimeOnCalendar.tsx
│  ├─ price / deposit / remaining <dl>, hidden note
│  └─ atoms/Button "Edit service", atoms/Button "Duplicate"
├─ components/ServiceEditorDialog.tsx         organisms/Dialog md + atoms/{Input,Textarea,Select,Switch,Button},
│                                            molecules/{FormField,Notice}; state from lib/draft.ts
├─ components/ClientPreviewDialog.tsx         organisms/Dialog + molecules/{LoadingState,ErrorState}; accordion (buttons)
└─ organisms/ConfirmDialog (delete, tone=danger)
lib/: tile.ts · pricing.ts · draft.ts · filters.ts (+ *.test.ts)
```

`lib/` contents: `tileInitial(name)` (Intl.Segmenter grapheme, V8 upper-casing rule),
`TILE_COLORS`, `tileColorOf`; `effectiveBuffer`, `calendarMinutes`, `serviceMeta(service)`
("15 min buffer · 25% deposit"), `depositBreakdown(service)` → `{ price, deposit, remaining,
label }` (uses `depositCents` and the new `remainingCents` from `lib/money.ts`); the draft module
above; `matchesFilters`, `selectionAfter`, `summaryText`.

## Responsive behaviour (from `services.css`)

| Viewport | Behaviour |
|---|---|
| > 1250 | Columns `minmax(0,1fr) clamp(358px,32%,422px)`, gap 22. Row grid `minmax(0,1fr) minmax(80px,14%) minmax(75px,13%) 52px 30px`, gap `clamp(9px,1.1vw,20px)`, inline padding 4; tile 43px / radius 13 / 18px; min row 90, labels 51, list heading 68. Details panel sticky at `top: calc(var(--wp-admin--admin-bar--height,32px) + 22px)`. |
| ≤ 1250 | Details 322px; row grid `minmax(0,1fr) 70px 62px 44px 27px`, gap 9, padding 0; tile 36 / radius 11; name 14px; pick 13px; tab gap 16; legend gap 12. |
| 1001–1130 | Details 300px; row grid `… 61px 60px 41px 24px`, gap 6; tile gap 8; meta 11.5px; legend 11.5px; details h2 24px. |
| ≤ 1000 | One column. Details panel becomes a 2-column grid (banner 28% full-height, `auto 100%` at 68%, body 22px padding); info block two columns (schedule left, payment `dl` right with divider); actions max 320px; header tools right-aligned. Selecting a row scrolls the details into view (`block: nearest`; `behavior: auto` when reduced motion). |
| ≤ 870 | Details single column: banner 110px cover; info block; payment `dl` under a top border; header wraps (tools under title). |
| ≤ 630 | List heading wraps (search full width, tabs 47px, gap 21); labels hidden; row grid `1fr 44px 28px`; pick shows tile + name, then duration (indented 46px) and price on a second line; meta line hidden; detail actions 12px, h2 23px; editor field pairs and preview summary collapse (duration hidden in preview rows). |
| ≤ 782 (WP mobile) | Interactive controls ≥ 40px tall/wide (existing `admin-responsive` rule): switch and "…" get a 40px hit area (visual size unchanged); dialogs are full-width sheets (C1 `Dialog`). No horizontal page scroll at 390. |
| `max-height: 840px` | List heading 58, labels 43, row 81, banner 118, detail body padding 18/20, schedule padding 16, editor gap 12. |

Empty catalogue: the list panel spans both columns and the details panel is not rendered.

## Motion (honours reduced motion via C1 tokens and kill switch)

| Element | Motion | Reduced motion |
|---|---|---|
| Tile on row hover | `translateY(-1px) scale(1.04)`, 250 ms spring | none |
| Row hover/selected background | 180 ms background/border | instant |
| Tab underline | `scaleX` 0→1, 170 ms | instant |
| Switch thumb/track | 200 ms thumb, 180 ms track | instant |
| Details `h2` on selection change | `sb-enter` 200 ms ease-out (keyed by id) | none |
| Time-on-calendar bars | `scaleX` from left 460 ms; buffer bar +150 ms delay | final width, no animation |
| Row menu | `sb-enter` 130 ms | none |
| Dialog open/close | C1 `Dialog` motion | per C1 |

## Accessibility

- Tabs are a `role=group` "Filter services" of `aria-pressed` buttons (C1 `FilterTabs`); search is
  `type=search` labelled "Search services"; the result count is announced through the header
  summary `aria-live=polite` and the list's `aria-busy` while refetching.
- Row pick button: `aria-pressed`, `aria-controls="service-info"`, name from its content.
  Switch: accessible name **"Active: {name}"** (existing spec). "…" button: "More actions for
  {name}", `aria-expanded`/`aria-haspopup=menu`. Menu: arrow keys, Esc closes and returns focus to
  the trigger.
- Details region `id="service-info"` is `aria-live=polite` + `aria-atomic` (V8). The meter is
  `aria-hidden`; the legend text carries the same numbers.
- Focus return: closing the editor (save or cancel) focuses the saved/selected row's pick button
  (cancel: the opener); delete → next selected row's pick button, or the empty-state button when
  the catalogue is empty; toggle keeps focus on that row's switch, or on the active tab when the
  row left the list (V8); closing client preview returns to "Client preview".
- Dialogs: title as accessible name, focus trap, Esc, focus first invalid field on submit (C1
  `Dialog`). Server save errors render in a `Notice` (`role=alert`) inside the dialog and keep the
  draft; inline money/deposit errors use `FormField` `error` (`role=alert`).
- Colour is never the only status signal: Hidden rows show a Hidden badge in the details panel and
  muted text; tile colour is decorative (`aria-hidden`).

## i18n

All strings `__()`/`_x()` with text domain `solo-booking`. New strings: "Services",
"%1$d active · %2$d hidden", "Client preview", "New service", "All services", "Active", "Hidden",
"Filter services", "Search services", "Service", "Duration", "Price", "Free", "%d min",
"%d min buffer", "No buffer", "%s deposit", "More actions for %s", "Edit service", "Duplicate",
"Hide service", "Show service", "Delete service", "Time on calendar", "%d min session",
"Service price", "Deposit", "Deposit (%s)", "Remaining balance", "None",
"Clients can’t book this service while it’s hidden.", "No services yet",
"Add your first service so clients can book a time with you.", "No matching services",
"Try a different name or clear the filters.", "Clear filters", "Service created", "Changes saved",
"Service visible to clients", "Service hidden · Existing bookings are unchanged", "Service deleted",
"Delete service?", "“%s” will be removed from your service list. This can’t be undone.",
editor labels ("Service name", "Description", "Optional", "Duration", "Price (%s)", "Buffer after
session", "Deposit", "No deposit", "Percentage", "Fixed amount", "Deposit (%)", "Deposit (%s)",
"%s on your calendar", "%s deposit", "Active", "Show this service on your booking page",
"Create service", "Save changes", "Cancel", "New service", "Edit service", "Duplicate service",
"Default (%d min)"), preview strings ("Choose a service", "with %s", "No services are available to
book.", "%s deposit at booking", "Preview only. Bookings are disabled."), error strings ("Couldn't
load services", "Couldn't save the service", "Couldn't update the service"). Durations use
`formatDuration` ("1h 15m"); money uses `formatMoney` (Intl currency from `soloBooking.currency`);
no dates on this screen. Header summary is not plural-sensitive ("1 active · 0 hidden"), and
`bookings_count` is never shown as prose, so no plural forms are needed. Long translations:
row meta and name truncate with ellipsis; detail text wraps (`overflow-wrap: anywhere`); header
actions wrap at ≤870. Logical properties only (RTL): menu aligns to `end`, the tile and the pick
text mirror, the meter fills from the inline start.

## Risks / Trade-offs

- [Column missing on a site whose `sb_db_version` equals the code version] → migrations only
  re-run when the version differs; C12 bumps the version. Dev/e2e/visual sites run
  `wp option delete sb_db_version` (added to `bin/e2e-setup.sh` and the C1 seed). Defensive: reads
  fall back to the id-derived colour and `BookingType` writes `tile_color` only through
  `BookingTypeService` after the migration check (`TileColor` assignment is skipped when the
  column does not exist — see task 1.5).
- [Archive race: owner opens Delete, a booking arrives] → server archives, response says so, UI
  shows the archived message and the row stays as Hidden.
- [`with_count` correlated sub-select per row] → ≤100 rows, indexed FK (`booking_type_id`).
- [Existing callers of `GET booking_types`] (`useAllBookingTypes`, tests) → default `per_page`
  stays 10 and default order stays id ascending (now explicit), so they are unaffected.
- [Selected-panel live region re-announces on every selection] → V8 behaviour, kept; revisit in
  C12 a11y sweep.

## Migration Plan

Additive: `up()` adds `tile_color varchar(16) DEFAULT NULL` if absent, then backfills `NULL` rows
in id order with `TileColor::pick` (idempotent: only `NULL` rows). `down()` drops the column.
Rollback = revert the change; leftover column is harmless; the table (and column) is dropped on
uninstall.

## Known deviations from V8

- The plugin top-bar variant (`services-topbar.png`) is not built (D5 of the roadmap).
- Editor dialog width follows C1 `Dialog size="md"` (530px) instead of V8's 510px unless `Dialog`
  exposes a width override at implementation time (no prop is added just for this).
- Price and deposit are text inputs with inline validation (existing `booking-types` spec) instead
  of `type=number` with browser bubbles.
- Buffer option 0 reads "Default (N min)" when a global buffer is set (V8: always "None").
- Row menu always offers Hide/Show service (V8 only when booked and active).
- Active switch name stays "Active: {name}" (existing spec; V8 "Active, {name}").
- Switch and "…" hit areas are 40px at ≤ 782px (V8: 21–31px).
- Details panel is sticky at all heights; V8's `:has(.service-row:nth-child(5):last-child)`
  stretch rule is a fixture artefact for exactly five rows and is not reproduced.
- Client preview intro omits "with {name}" when the owner has not entered a name (V8 falls back to
  "with there").
- Success toasts use V8 copy ("Service created", "Changes saved") instead of the server messages;
  the server message is used for the archived outcome and for errors.
- `tests/visual` seed renders colours exactly as V8 only because the five fixture services have
  distinct initials and ids 1–5.
- 820px: the compared plugin screen auto-folds the WordPress menu (WP behaviour) and wraps header
  actions as on every other V8 screen, so full-page diff is high (≈30% expanded, ≈16% folded); the
  Services content itself matches.
- Seed creates the catalogue last-to-first so V8's newest-first order matches, and sets V8's tile
  colours explicitly.
- Dialog fields have V8 placeholders; the estimate omits the deposit part when there is none.

## Reconciliation with C4 and implementation notes

- `CoastalBanner` atom dropped: the details banner reuses `.sb-coast-art` + `bg-surface-warm`.
- No `useToggleBookingType`: the switch/menu reuse `useSaveBookingType` with `recordToPayload`.
- C4 hooks preserved: `useSetupReturn().bar`, auto-open of the editor when `?step=service` and the
  catalogue is empty, `onSaved()` after every save and after a toggle only when switching ON.
- `Dialog` gained `onOpenAutoFocus`; `ConfirmDialog` gained controlled mode, `busy` and `error`.
- The column-absent guard for `tile_color` was dropped; C12 bumps the version so migrations re-run.
- A negative price is left to the server (422 shown in the dialog).
