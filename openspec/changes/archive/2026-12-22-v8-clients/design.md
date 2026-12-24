## Context

- `Booking::scopeClients` (C2) already groups non-expired bookings by `LOWER(email)` and exposes
  `bookings_count`, `total_paid`, `confirmed_count` (APPROVED), `last_booking`, `next_booking`
  (slot-holding bookings only, relative to a `$now` captured once), `latest_id`, `activity_utc`.
  `Booking::clientAggregates()` wraps it with a fixed `activity_utc DESC` order, page size 10 and
  search only; `Booking::forClient()` backs `GET clients/bookings`.
- Name and phone of a client are those of the newest record (`MAX(id)`), fetched with one
  `where_in('id', …)` after pagination.
- V8 (`clients.js`) groups, filters, sorts and exports in the browser over sample data. That logic
  is **not ported**: the server owns it, the UI only renders and sends params.
- `BookingExport` is the export precedent: service builds rows, `Support\Csv::build` escapes
  formula cells (`= + - @ \t \r`), the route sits in the `AuthMiddleware` group and returns
  `{ filename, csv }` as JSON that the UI turns into a download (`downloadCsv`).
- C1 provides the components, tokens (incl. density under `max-height:840px`), `Dialog`/`Drawer`,
  portal, motion kill switch. C6 will own the booking editor and the shared module.

## Decisions

### D1. One scope for list, counts and export

```php
Booking::query()->clientDirectory( $search, $filter, $sort, $direction, $now )
```
`scopeClientDirectory` = `clients( $now )` + search + filter + sort. Services add only paging
(`paginate`) or chunking (`chunk(500)`); the controller never builds SQL. List, `meta` counts and
export therefore cannot drift.

```php
public const CLIENT_SORTABLE = array(
	'name'  => 'client_name',     // name of the newest record
	'count' => 'bookings_count',
	'last'  => 'last_booking',
	'next'  => 'next_booking',
	'paid'  => 'total_paid',
);
```
- Filters are `having()` calls on existing aggregates, exposed as two scopes (also used by `meta`):
  `scopeReturning` → `having( 'confirmed_count', '>=', 2 )`;
  `scopeWithoutNextBooking` → `having( 'next_booking', null )`. `unbooked` therefore means "no
  upcoming approved-or-pending booking" (V8 `!c.next`; `next_booking` already restricts to
  `HOLDING_SLOT`, so cancelled/rejected future bookings do not count).
- Sort: `last`/`next` use `order_by_nulls_last( col, dir )` so clients without a date are always
  last in both directions (V8 `compareClients`); the others use `sort_by( $key, $dir, CLIENT_SORTABLE )`.
  Tie-break always appended: `client_name ASC, latest_id DESC` (V8 breaks ties by name ascending;
  `latest_id` makes pages stable). Default when `sort` is absent: `next` ascending.
- `scopeClients` gains two aggregates, both pure and ONLY_FULL_GROUP_BY-safe:
  `MIN(start_local) AS first_booking` and
  `SUBSTRING( MAX( CONCAT( LPAD( id, 12, '0' ), name ) ), 13 ) AS client_name` (the newest
  record's name without a correlated sub-select or `GROUP_CONCAT` length limit).
- Search (any booking of the client, non-expired): existing name/email/phone `LIKE`, plus, when the
  term has no letters and contains digits, a digits-only phone match
  (`REPLACE(…phone…)` stripping space `-` `(` `)` `+` `.` compared with `LIKE %digits%`) so
  "5550101" finds "(555) 010-1" — V8 `digits` rule. Done with nested `REPLACE` (MySQL 5.7 has no
  `REGEXP_REPLACE`). The search stays a `select_raw( 'SUM(…) AS matches' )` + `having( 'matches', '>', 0 )`
  inside `scopeClientDirectory`.

*Rejected:* keeping `clientAggregates()` and adding params (a second place that builds the query
for export); a generic `filter` free-text param (injection surface, spec says whitelists);
PHP-side filtering/sorting (breaks totals and pagination); a normalised `email_key` column or
functional index now (see Risks).

### D2. "Today" and "upcoming" come from the server

Rows need "Today / Tomorrow" labels and the profile needs "upcoming" for ordering and badges. The
browser's zone may differ from the business zone, so the server sends `meta.today` (business-local
`Y-m-d`, from `TimezoneService::getBusinessTimezone()`), and each profile booking carries
`upcoming: boolean` (`holdsSlot && start_utc >= now`, the same rule as `next_booking`). The UI
never compares instants itself. *Rejected:* `Date.now()` + `start_local` (wrong across zones/DST).

### D3. Profile endpoint replaces `clients/bookings`

`GET clients/profile?email=` returns the aggregates for one client (same `scopeClients` with
`where( 'email', $email )`, so definitions match the list), the newest-first history (max 500
non-expired bookings, `with( array( 'payment', 'bookingType' ) )`) and the Book-again service.
`GET clients/bookings` has no remaining caller and is removed (not kept as dead code).

`rebook_booking_type_id` = `booking_type_id` of the client's latest past slot-holding booking
(`last`), else the earliest upcoming slot-holding one (`next`), else the newest booking
(V8 `last || next || latest`). It is computed in `ClientService::rebookTypeId()` from the loaded
history (documented limit: a client with more than 500 bookings is judged on the newest 500). The
UI pre-selects it only if the service is active — decided by the shared `NewBookingDrawer`
(assumption in proposal) — otherwise the first active service is used.

The profile is fetched by email, independent of the list page, so selecting a client that is not on
the current page (after **New booking**) still renders. Name, email, phone shown in the profile
come from this response; the list row supplies the placeholder while it loads.

*Rejected:* returning the profile inside each list row (N×history); a client id (clients have no
table); client-side computation of the service (server is authoritative for definitions).

### D4. Export: `GET clients/export`

Same params as the list minus `page`/`per_page`. Service `ClientExport::csv( $params )` builds the
directory scope, `chunk( 500 )`, hydrates newest-record contact details per chunk, builds rows, and
returns `{ filename, csv, count }` via `Csv::build` (BOM, CRLF, formula-injection escaping reused —
nothing re-implemented). Columns (translated header): Client, Email, Phone, Bookings, Last booking,
Next booking, Total paid (`<CURRENCY>`). Dates are business-local `Y-m-d H:i`, money
`Money::toDecimal`. Filename `solo-booking-clients-YYYY-MM-DD.csv`. Admin only through the existing
`AuthMiddleware` group. A phone starting with `+` receives the shared leading apostrophe like in the
bookings export (deliberate: the shared protection is not weakened for one column).

*Rejected:* streaming download (bookings export does not; non-goal); a separate query for export.

### D5. API contract

All routes are in the `AuthMiddleware` group (admin, `manage_options`).

**`GET /solo-booking/v1/clients`**

| Param | Rule | Default |
|---|---|---|
| `page` | integer ≥ 1 | 1 |
| `per_page` | integer 1–100 (values outside → 422) | 10 (UI sends 7) |
| `search` | string ≤ 100 chars, trimmed | `''` |
| `filter` | `all` \| `returning` \| `unbooked` | `all` |
| `sort` | `name` \| `count` \| `last` \| `next` \| `paid` | `next` |
| `direction` | `asc` \| `desc` | `asc` |

Invalid values → **422** (`ValidationException`, via `ClientListRequest`); validation is strict at
the API even though the builder ignores unknown sort keys. Response `data`:

```jsonc
{
  "results": [ { "name": "string", "email": "string", "phone": "string|null",
                 "bookings_count": 0, "total_paid": 0 /*cents*/, "returning": false,
                 "last_booking": "Y-m-d H:i:s|null", "next_booking": "Y-m-d H:i:s|null" } ],
  "count": 0, "total": 0, "limit": 7, "current_page": 1, "has_more": false,
  "meta": { "clients": 0, "returning": 0, "today": "Y-m-d" }   // unfiltered by search/filter
}
```
`total` is the number of clients matching search+filter (counted before `LIMIT`); `meta.clients` /
`meta.returning` ignore search and filter (header summary, first-run state vs "No matching
clients"). A page past the end returns `results: []` with the real `total`.

**`GET /solo-booking/v1/clients/export`** — params `search, filter, sort, direction` (same rules).
`data: { filename: string, csv: string, count: int }`. 422 on invalid params; 401/403 anonymous or
non-admin with no body data.

**`GET /solo-booking/v1/clients/profile?email=`** — `email` required, ≤ 254 chars. `404` (existing
not-found envelope) when the email has no non-expired booking. `data`:

```jsonc
{ "client": { "name","email","phone"|null,"bookings_count","total_paid","returning",
              "first_booking","last_booking"|null,"next_booking"|null,
              "rebook_booking_type_id": 0|null },
  "bookings": [ { ...Booking JSON incl. payment, "service_name": "string", "upcoming": true } ],
  "truncated": false, "today": "Y-m-d" }
```
`bookings`: newest first by `start_utc DESC, id DESC`, ≤ 500; `truncated` true when more exist.
Expired bookings never appear. `description` (notes) is present because opening an appointment
shows its own notes, but is never sent to Book again.

**Removed**: `GET /clients/bookings`.

### D6. Data flow and query invalidation

```
useClients( {page, perPage:7, search(debounced 300ms), filter, sort, direction} )
  key  ['clients','list',{…}]           keepPreviousData, refetchInterval 60 s, refetchOnWindowFocus
useClientProfile( email )               enabled when a client is selected
  key  ['clients','profile', email.toLowerCase()]
useExportClients()                      mutation → downloadCsv(filename, csv) → toast "Exported N clients"
```
Page state (`filter`, `sort`, `direction`, `search`, `page`, `selectedEmail`) is local `useState`
in `features/clients/index.tsx`, reset rules in `lib/selection.ts`:
changing filter/search/sort/direction resets `page` to 1 and re-selects the first row of the new
page; paging re-selects the first row of the new page; a background refetch never changes the
selection; if the selected client is no longer returned by the profile endpoint (404) selection
falls back to the first row.

Invalidation uses the existing `useInvalidateBookings()` (prefix `['clients']` covers list and
profile): create booking (header, Book again, C6 flows), update, cancel, delete, mark paid. The
60 s `refetchInterval` (paused while the tab is hidden) keeps last/next in step as time passes —
V8 recomputes at each booking start/end; a 60 s lag is the accepted simplification.
Query keys live in `queryKeys.clients` (existing `['clients']` root).

### D7. Component tree

```
features/clients/index.tsx                      page: state, queries, wiring
 └ PageLayout (C1)  title "Clients", tile <PageMark name="clients">, summary, preferenceRows
    ├ actions: Button[secondary, icon download] "Export CSV"  ·  Button[primary, icon plus] "New booking"
    ├ components/ClientDirectory.tsx             <Panel as="section" aria-label="Client directory">
    │   ├ SectionHeading-less toolbar: FilterTabs (C1)  +  SearchField (C1, debounced by page)
    │   ├ components/ClientSortHeader.tsx        sort buttons (role=group "Sort clients")
    │   ├ components/ClientRow.tsx × 7           <button aria-pressed aria-controls="client-profile">
    │   │     Avatar(md, seed=email) · name/email|phone · count · last · next (components/BookingDateCell.tsx) · paid
    │   ├ LoadingState(skeleton rows) | ErrorState(onRetry) | EmptyState | NoResults (C1)
    │   └ Pagination (C1)  "1–7 of 19 clients", "1 / 3"
    └ components/ClientProfile.tsx               <Panel as="aside" id="client-profile" aria-label="Selected client">
        ├ ProfileBanner (coast art, token background; decorative)
        ├ Avatar(xl) · Button[secondary,sm] "Book again" (icon rebook)
        ├ name (editorial h2, aria-live=polite) + "Client since …" line
        ├ CopyField variant="row" ×2 (email, phone if present)           (C1 molecule, amended)
        ├ SectionHeading "Bookings (n)" + Button[plain] "View all →"
        └ components/ProfileVisit.tsx × 3  (StatusBadge | past price, chevron)
    components/ClientHistoryDialog.tsx           Dialog size md: identity + total paid + ProfileVisit(full) list
 lib/ (Jest):  timeline.ts · selection.ts · bookingDate.ts · params.ts · clientSince.ts
 api.ts        useClients · useClientProfile · useExportClients
```
Atoms/molecules used from the C1 inventory: `Button`, `Avatar`, `Panel`, `StatusBadge`,
`FilterTabs`, `SearchField`, `Pagination`, `Dialog`, `CopyField`, `SectionHeading`, `PageMark`,
`Skeleton`, `LoadingState`, `EmptyState`, `NoResults`, `ErrorState`, `Tooltip`, `useToast`.
`ClientRow`/`ClientSortHeader` are feature-local (the grid with hidden columns per breakpoint is
specific to this screen); `ClientRow` wraps `DataRow` if C1's `DataRow` can render as a button with
`pressed`, else it is a plain `<button>` using the same row tokens — decided in task 2.4, no new
shared component either way.

Pure logic (`lib/`):
- `timeline( bookings )` — upcoming (server `upcoming`) ascending, then every other booking newest
  first (V8 `timeline`); `recent = timeline.slice(0, 3)`.
- `bookingDateCell( startLocal | null, today )` → `{ kind: 'none' | 'today' | 'tomorrow' | 'date', date, time }`
  (V8 `bookingDateLabel`); year shown only when it differs from the business-local year.
- `clientSince( first, today )` → `{ kind: 'since' | 'first', date }` ("Client since November 2026" /
  "First booking on Dec 18" when the first booking is still in the future).
- `nextSortState( current, key )` — clicking the active key flips direction; a new key starts
  descending for `paid | last | count`, ascending otherwise (V8).
- `listParams( state )` → `URLSearchParams` (omits defaults); `exportParams( state )`.
- `resolveSelection( results, selectedEmail, reason )` → email to select (see D6).

### D8. Shared component amendments (rule: no parallel components)

- `Avatar` gains `size: 'xl'` (64 px; 57 px under `short`), border `4px solid surface`, soft shadow;
  tone stays stable from `seed` (lower-cased email).
- `CopyField` gains `variant: 'band' | 'row'` and `icon?: IconName`. `row` is the V8 contact row
  (leading icon, value, trailing copy icon turning into a check for 1.8 s, accessible name
  "Copy email, jordan@…", `title="Copy email"`). On clipboard failure the row variant opens a
  `Dialog` size `sm` titled "Copy email" / "Copy phone number" with a read-only input,
  pre-selected (V8 fallback); `band` keeps its C1 behaviour.
Both are documented in the C1 inventory when this change is implemented (a one-line edit to the
C1 table; C1 is not yet implemented, so no breaking change).

### D9. Responsive behaviour (viewport queries as V8; tokens from C1 D5)

| Viewport (V8 query) | Behaviour |
|---|---|
| ≥ 1251 | Two columns: directory + profile (profile column = V8 `.columns` split). Row grid `minmax(0,1fr) 12% 16% 17% 12%`, gap `clamp(12px,1.2vw,23px)` |
| ≤ 1250 | Row grid `1fr 68px 84px 95px 72px`, gap 8, 13 px text, 11.5 px headings, avatar gap 9 |
| 1001–1155 and ≤ 850 | **Last booking** column and its heading hidden: `1fr 68px 95px 72px` |
| 1001–1110 and ≤ 630 | Phone replaces email under the name |
| ≤ 1000 (`tablet`) | One column: profile below the directory (max-width 100 %, banner 120 px); selecting a row scrolls the profile into view (`block:'nearest'`, smooth unless reduced motion) |
| ≤ 630 | **Bookings** column hidden: `1fr 88px 65px`, gap 6, avatar 31 px, name 13 px; history dialog padding 16, identity wraps, history rows `1fr 83px 66px`, chevrons hidden |
| ≤ 375 | **Total paid** hidden too: `1fr 88px`; filter gap 11 |
| ≥ 1001 and 7 rows | Profile stretches to the directory height and spreads its three visits (`full-preview`) |
| `max-height: 840` | Density tokens: heading row 43 px, banner 112 px, portrait 57 px, visit rows 58 px |
| ≤ 782 | Interactive controls ≥ 40 px (existing `admin-responsive` rule): sort buttons 40 px |

Hidden columns hide their sort button too (V8); the active sort still applies. No horizontal page
scroll at 390 px or wider.

### D10. Motion

Under `prefers-reduced-motion: no-preference` and with Reduce motion off: portrait `sb-appear`
240 ms; profile name and each recent visit `sb-enter` 200 ms with 0/40/80 ms stagger, re-triggered
when the selected client changes (profile subtree is keyed by email); row hover background fade
150 ms and avatar lift 1 px (180 ms); visit chevron slides 2 px (180 ms); copy icon → check swap.
Reduced motion (OS or preference): C1's kill switch stops all animation/transition; the copy icon
still swaps to a check (state change, not motion); scroll-into-view uses `behavior:'auto'`.

### D11. Accessibility

- Filters: `role="group"` "Filter clients", buttons `aria-pressed`; **Returning** has a focusable
  tooltip "At least two confirmed bookings" (`Tooltip`, shows on focus, Esc dismisses).
- Search input `aria-label` "Search by name, email or phone", placeholder "Search clients".
- Sort buttons in `role="group"` "Sort clients"; each `aria-label` "Sort by Client" /
  "Sort by Client, currently ascending|descending"; indicator `↑ ↓` is `aria-hidden`.
- Rows are buttons: `aria-pressed`, `aria-controls="client-profile"`; accessible name comes from the
  visible content (name, email or phone, count, dates, paid), so `label-content-name-mismatch` holds.
- Live regions: header summary (`aria-live=polite`), pager count (`role=status`), profile name
  (`aria-live=polite`), toasts (`role=status`, errors assertive per C1).
- Dialogs (history, copy fallback): C1 `Dialog` — focus trap, Esc, focus returns to the trigger
  (**View all**, copy row). Opening an appointment closes the history dialog first, then opens the
  booking drawer; its close returns focus to the visit button (or **View all** if it came from the
  history dialog, or the selected row if the trigger no longer exists).
- Book again disabled (`aria-disabled`, not focus-trapped away) until the profile has loaded.
- Visible focus ring everywhere (C1). Colour contrast per tokens; `#979d99` "no date" dash is
  decorative text with `aria-label="None"`.

### D12. i18n

All strings via `@wordpress/i18n` (`solo-booking`). Plurals with `_n`: "%d client(s)", "%d returning"
(count only, no plural form), "%d booking(s)", "Exported %d client(s)". Range text
`translators: 1: first, 2: last, 3: total` → "1–7 of 19 clients". Dates/times via
`lib/format.ts` (`Intl`, site locale; "Today" / "Tomorrow" are translated words; month-year
"November 2026" via `Intl`). Money via `formatMoney` (integer cents;
"Free" only for a zero **price** in booking rows). Strings: "Clients", "Export CSV", "New booking",
"All clients", "Returning", "No next booking", "At least two confirmed bookings", "Search clients",
"Search by name, email or phone", "Client", "Bookings", "Last booking", "Next booking",
"Total paid", "Sort clients", "Sort by %s", "currently ascending/descending", "Client directory",
"Selected client", "Book again", "Client since %s", "First booking on %s", "Copy email",
"Copy phone number", "Email copied", "Phone number copied", "Select and copy", "Bookings (%d)",
"View all", "Booking history", "%s paid", "Free", "Confirmed" (status labels from `StatusBadge`),
"Your first client starts here", "Each booking adds the client’s contact details and appointment history automatically.", "No matching clients",
"Try another name, email address or phone number.", "Clear filters", "Couldn't load clients",
"Couldn't load this client", "Retry", "Couldn't export clients", "Showing the latest %d bookings.",
"Today", "Tomorrow". Server: CSV header labels via `__()`; picked up by `bin/make-pot.sh`.

## Risks / Trade-offs

- **Grouping performance**: `GROUP BY LOWER(email)` scans `sb_bookings` (no index on lower(email)).
  Acceptable for a solo business; gate in verification: seeded 20 000 bookings / 5 000 clients must
  list, filter and sort in < 500 ms and export in < 5 s on the CI MySQL. If it fails, add a stored
  generated `email_key` column + index through a new idempotent migration (and uninstall note) —
  not before.
- **`client_name` via `MAX(CONCAT(LPAD(id,12,'0'),name))`** relies on ids < 10¹² and string
  collation of the name for sorting (case-insensitive, like `localeCompare` ≈). Covered by tests with
  mixed case, accents and ties.
- **Stale last/next** up to 60 s; mutations and window focus refetch immediately.
- **Pending semantics (roadmap D1)**: "No next booking" counts an in-flight card checkout
  (`pending`) as a booking that holds the slot (V8 says "confirmed or pending"); it expires after
  30 min and the client then reappears in the filter.
- Book again depends on C6's shared module (assumption in proposal).

## Migration Plan

No schema/option change. Deploy order: PHP and UI ship together (the UI no longer calls
`clients/bookings`). Rollback = revert the change.

## Reconciliation (implementation)

- C6 delivered `BookingDialog({ bookingId, booking?, onClose, onCloseAutoFocus? })` and
  `NewBookingDialog({ open, prefill?, onClose, onCreated?, onCloseAutoFocus? })` (dialogs, not drawers)
  from `@/shared/booking-editor`; the screen uses them as is (`onCreated` / `onCloseAutoFocus` already present).
- `Booking::clientAggregates()` / `forClient()` were removed as planned (1.4); the list, profile and export
  all go through `scopeClients` + `scopeClientDirectory`.
- Focus: the history dialog's close explicitly focuses **View all** (no Radix Trigger, so Radix's default
  restore is unreliable); opening an appointment from the history marks a hand-off so the booking
  dialog's close returns to **View all**.
- C1 inventory amendments (`Avatar` `xl`, `CopyField` `row`) are documented here (D8) rather than in the
  archived C1 folder, which this change does not touch.

## Verification notes

- **Performance gate (5.4)**, MariaDB 10.11, 20 000 bookings / 5 000 clients, `ClientService::list`
  (paginate + both meta counts): all 327 ms, returning 325 ms, unbooked 316 ms, sort paid 326 ms,
  sort name page 50 409 ms, digits search 433 ms, name search 422 ms; export of 5 000 clients 1.23 s.
  `EXPLAIN`: `type ALL` (possible `idx_status`), `Using where; Using temporary; Using filesort` — the
  expected full scan of `GROUP BY LOWER(email)`. Under the gate, so no `email_key` migration.
- **Refunds (5.5)**: `total_paid` = `SUM(paid_amount)`, which is **net of refunds** now that C8 has
  landed: the webhook's `recordRefund` keeps `bookings.paid_amount` net (0 after a full refund) and
  `AddPaymentReceiptColumns` back-fills existing rows (CONTRACTS.md "Refunds"). Clients therefore
  never subtracts `payments.refunded_amount` itself.
- **Export at scale**: `chunk(500)` re-ran the grouped query with OFFSET per chunk (7.7 s for 16 000
  distinct clients, review finding). `ClientExport` now reads the grouped rows once with an unpaged
  `get()` and loads the newest records in `where_in` batches of 500. Worst case, 16 000 bookings with
  16 000 distinct clients: export 0.50–0.58 s (gate 5 s). The list at that size takes 0.55–1.2 s
  (paginate count + page + two `meta` counts, each a full grouped scan), over the 500 ms gate that was
  set for 5 000 clients. Follow-up if solo businesses ever get there: one grouped pass for both `meta`
  counts, or the `email_key` column + index.

## Known deviations from V8

- Profile/directory data comes from REST, so selecting a freshly booked client does not jump to its
  page in the list (V8 does); the profile and row highlight still follow when on the visible page.
- History dialog uses `Dialog size="md"` (530 px) instead of V8's 565 px.
- Last/next recalculation lags up to 60 s instead of firing at each booking boundary.
- Sort buttons and rows are ≥ 40 px at ≤ 782 px (WP admin rule) instead of V8's 32 px / 36 px.
- The **Returning** hint is a focusable tooltip rather than a native `title`.
- Phone numbers starting with `+` carry the shared CSV apostrophe in the export.
- History is capped at 500 bookings per client (V8 has no cap).
- No layout preference rows beyond C1's "Page layout"; the plugin top bar is not built.
- Empty directory uses V8's first-run copy ("Your first client starts here", admin.js `firstScreen`);
  the spec was updated to match.
- Book again: the date starts at the shared dialog's default day (V8 does the same); only the time is unchosen.
- Visual compare: remaining differences are seed data only (concept dates/slots differ from the seeded
  ones); layout, type, spacing and colours match at 1920, 1366, 1024, 820 and 390.
