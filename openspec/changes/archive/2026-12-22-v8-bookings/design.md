## Context

- Today: `GET bookings?status&search&page` (`Booking::status()->matching()->with('payment')->paginate($page)`,
  fixed limit 10) plus `counts` by status; `GET bookings/export?status&search` (`BookingExport`,
  `chunk(500)`, id order); `GET admin/slots?booking_type_id&month` (month of `"HH:MM-HH:MM"` slots,
  cached, step = duration + buffer); booking JSON embeds `payment` but not the service, so the UI
  pages through every service (`useBookingTypeName`) to name rows.
- UI: `features/bookings/index.tsx` (status tabs table), `BookingDrawer` (view/edit incl. a status
  select), `NewBookingDrawer`, `SlotPicker` (calendar + range chips), `PaymentStatusPill`,
  `payment.ts`, `validation.ts`. Dashboard imports `NewBookingDrawer` across features.
- `lib/api.ts` throws a plain `Error(message)`; the UI cannot tell a slot conflict from any other
  failure. Conflicts are `Exception(…, 409)` from `BookingService::assertSlotAvailable()` or a
  `ValidationException` (422, "The selected time is no longer available.") from
  `SlotService::assertBookable()`.
- Editing: `admin/slots` counts the edited booking as busy, so its own and overlapping times are not
  offered; `updateFromAdmin` re-prices on service change even when the payment is completed.
- C2 (archived) gives scopes, `when()`, `where_group`, `where_range`, `paginate()` totals,
  `chunk()`, `select_raw()`, `Support\Period`. C3 adds `App\Services\BusinessHours` (per local day:
  weekly hours, custom hours replace them, time off subtracts) and `Booking::startingIn(Period)`.
- V8 semantics (`schedule.js`, `bookings.js`): *holds time* = approved | pending; *upcoming* =
  session end after now (any status); Upcoming view = holds time ∧ upcoming; Pending = status
  pending; Past = not upcoming; All = upcoming first (chronological), then past (reverse).

## Goals / Non-Goals

**Goals:** V8 agenda + week panel + dialogs at every V8 breakpoint; all filtering/ordering/totals on
the server before pagination; list ↔ CSV parity by construction; a shared booking-editor module
with a stable API for C3/C7/C8; slot-conflict recovery that never loses input.

**Non-Goals:** see proposal (no confirm/approval, no sort param, no date ranges, slot grid unchanged).

## Decisions

### D1. One filter object, one scope → list, export and locate cannot drift

`Support\BookingFilters` (immutable, built only by `BookingFiltersRequest`):
`view` (string), `status` (?string), `search` (string), `bookingTypeId` (?int), `date` (?Period —
one local day), `nowUtc` (string, captured once per request).

```php
// Booking
public static function scopeFiltered( QueryBuilder $q, BookingFilters $f ): QueryBuilder {
	return $q->inView( $f->view, $f->nowUtc )
		->status( (string) $f->status )
		->matching( $f->search )
		->ofType( $f->bookingTypeId )
		->when( null !== $f->date, static fn ( $q ) => $q->startingIn( $f->date ) );
}
public static function scopeInView( QueryBuilder $q, string $view, string $nowUtc ): QueryBuilder; // where + ORDER BY
public static function scopeOfType( QueryBuilder $q, ?int $id ): QueryBuilder;                   // no-op on null
```

`scopeInView`:

| view | WHERE | ORDER BY |
|---|---|---|
| `upcoming` | `status IN HOLDING_SLOT AND end_utc > now` | `start_utc ASC, id ASC` |
| `pending` | `status = pending` | `start_utc ASC, id ASC` |
| `past` | `end_utc <= now` | `start_utc DESC, id DESC` |
| `all` | — | `order_by_raw('end_utc > %s DESC', [now])`, `order_by_raw('CASE WHEN end_utc > %s THEN start_utc END ASC', [now])`, `start_utc DESC, id DESC` |

Controller `index` = `Booking::query()->filtered($f)->with(['payment','bookingType'])->paginate($page, $perPage)`;
`BookingExport::csv(BookingFilters $f)` = the same `filtered($f)` + `with` + `chunk(500, …)`.
*Rejected:* a `sort`/`order` param over `$sortable` (V8 has no sortable columns here; ordering is a
property of the view); computing "all" order with two queries and stitched pages (fragile totals).

### D2. `QueryBuilder::order_by_raw( string $expression, array $bindings = [] )`

Developer-written expression (same contract as `select_raw`), appended to ORDER BY in call order
with `order_by()` entries; its bindings are bound after WHERE/HAVING bindings. `unpaged()`/`count()`
drop raw orders and their bindings; `chunk()` keeps them (offset paging). Never receives request
text. *Rejected:* `select_raw` aliases + `order_by(alias)` (select_raw replaces `*`, forcing a
`table.*` select in every view); `where_raw` style free form (C2 D3 forbids it).

### D3. Summary, today and locate

- `Booking::agendaSummary( string $nowUtc, Period $today ): array{upcoming:int,today:int,pending:int,all:int}`
  — one query: `COUNT(*)`, `SUM(status IN holding AND end_utc > now)`,
  `SUM(status IN holding AND start_utc >= todayStart AND start_utc < todayEnd)`, `SUM(status = pending)`
  via `select_raw`. Unfiltered (header and tab counter describe the whole calendar, as V8).
- `today` = business-local `Y-m-d` (`Period::preset('today')`).
- `Booking::pageOf( int $id, BookingFilters $f, int $perPage ): ?int` — only for views `upcoming`,
  `pending`, `past`: `null` when the booking is not in `filtered($f)`; else counts filtered rows
  ordered before it (`where_group(start_utc < X OR (start_utc = X AND id < id))`, mirrored for
  `past`) → `intdiv(before, perPage) + 1`. `index` uses it when `locate` is given and non-null,
  otherwise `page`. Used after a save to land on the row (V8 `afterBookingChange`).
  *Rejected:* client-side search over pages (O(pages) requests).

### D4. Week schedule read is its own endpoint

`BookingScheduleService::forPeriod( Period $p ): array` →
`days` from `BusinessHours` (C3) and `bookings` = `Booking::holdingSlot()->startingIn($p)->with('bookingType')->order_by('start_utc','ASC')->order_by('id','ASC')->get()`
mapped to `{id, name, status, service, start_local, end_local, duration_minutes, buffer_minutes}`;
`duration_minutes` = (end_utc − start_utc)/60 (stored instant, survives DST and later service
edits); `buffer_minutes` = `SlotService::bufferMinutes($type)` (own buffer, else global
`buffer_after`; 0 when the type is gone and no global) — the same buffer conflict checks use.
Span ≤ 42 local days (week panel uses 7). *Rejected:* `GET bookings?fields=timeline` without
pagination (couples two consumers to one contract and breaks the per_page cap);
a separate working-hours implementation (C3 owns `BusinessHours`).

### D5. Slots: exclusion and next available day

- `SlotService::getMonthlySlots( $type, $month, $year, ?int $excludeBookingId = null )`;
  `Booking::getBookedSlotsForMonth( $month, $year, ?int $excludeId = null )` skips that row; the
  cache key gets `_x{id}` when set. Admin-only (`admin/slots`); public slots unchanged.
- `SlotService::nextAvailableDate( $type, string $afterDate, ?int $excludeBookingId ): ?string` —
  walks months from `$afterDate`'s month while the month start ≤ today + `max_advance`, returning
  the first date > `$afterDate` with ≥ 1 slot (cached months, so ≤ 13 cheap reads).
- Edit-mode chips = server slots for the date ∪ the booking's current start when the date and
  service are unchanged (V8 `available(…, current)`; `updateFromAdmin` does not re-run
  `assertBookable`, so keeping the current time always saves).
*Rejected:* computing the next day client-side by fetching months until empty (needs
`max_advance` in the browser, N round trips).

### D6. Machine-readable slot conflicts

New `App\Exceptions\SlotUnavailableException extends RuntimeException` with
`__construct( string $message, int $status = 409 )` and `errorCode(): string` = `slot_unavailable`.
Thrown by `BookingService::assertSlotAvailable()` (409, both messages unchanged) and
`SlotService::assertBookable()` for the "no longer available" case (status **422**, so the public
form's existing handling and tests are unchanged; the "Invalid or unavailable time slot" parse
failure stays a plain `ValidationException`). `ApiExceptionHandler` adds `'code' => $e->errorCode()`
to the JSON of any deliberate 4xx exception that has `errorCode()`. UI: `lib/api.ts` throws
`ApiError extends Error { status: number; code?: string }`; `isSlotConflict(err)` =
`err.code === 'slot_unavailable'`. *Rejected:* matching message text (translated); turning the 422
into 409 (breaks public-flow contract).

### D7. Service is locked after a completed payment (server rule)

`updateFromAdmin`: when `booking_type_id` differs and the booking's payment is completed → 
`ValidationException( __( "The service can't be changed after a payment was received.", 'solo-booking' ) )`.
UI disables the select with the hint "Service locked after payment" (V8). *Rejected:* UI-only
lock (roadmap rule 4: server authoritative on money).

### D8. Dialogs, view-switched, in a shared module (D6 of the roadmap: follow V8)

V8 swaps content inside one `<dialog>`. `BookingDialog` is one C1 `Dialog` (size md, 530) whose
view is `details | edit | cancel | delete | cash`; the title changes, focus moves to the new view's
first control (confirm views: the Back button), Back returns to `details` with focus on the action
that left it. `NewBookingDialog` is a separate `Dialog` (md) hosting the same `BookingForm`.
*Rejected:* nested dialogs (double backdrops, focus-return chains); keeping drawers (V8 is centred).

### D9. Shared module API (`ui/src/shared/booking-editor/`, import only via `index.ts`)

```ts
export function BookingDialog( props: {
	bookingId: number | null;            // null = closed
	booking?: Booking;                   // optional initialData for the detail query
	onClose: () => void;
	onChanged?: ( change: BookingChange ) => void;
} ): JSX.Element | null;
export function NewBookingDialog( props: {
	open: boolean;
	onClose: () => void;
	initialDate?: string;                // 'Y-m-d'; ignored when before today
	prefill?: BookingPrefill;            // contact + service only; notes are never prefilled
	onCreated?: ( booking: Booking ) => void;
} ): JSX.Element;
export function SlotPicker( props: {
	bookingTypeId: number; date: string; time: string | null;
	minDate: string; excludeBookingId?: number; currentStart?: string;
	conflict: SlotConflict | null;
	onDateChange( date: string ): void; onTimeChange( time: string ): void;
} ): JSX.Element;
export type BookingChange = { kind: 'created' | 'updated' | 'cancelled' | 'deleted' | 'paid'; booking?: Booking };
export type BookingPrefill = { name: string; email: string; phone?: string; booking_type_id?: number };
export type SlotConflict = { date: string; time: string };
export { useBooking, useCreateBooking, useUpdateBooking, useCancelBooking, useDeleteBooking,
	useMarkPaid, useSlots, useNextAvailableDate, invalidateBookingData } from './api';
export { paymentLabel, priceLabel, canRecordCash, canCancelBooking, canDeleteBooking,
	remainingBalance, holdsTime, isSlotConflict, sessionMinutes } from './lib';
```

Layout: `index.ts`, `api.ts`, `lib/{payment,slots,validation}.ts` (+ `.test.ts`),
`components/{BookingDialog,BookingDetails,BookingForm,NewBookingDialog,SlotPicker,ConfirmView,TicketCard}.tsx`.
`prefill.booking_type_id` is used only when that service is active. Contract for C7 (which assumed
`BookingDrawer`/`NewBookingDrawer`): same props semantics (`onClose`, `prefill`, `onCreated`), new
names because they are dialogs. *Rejected:* keeping the editor in `features/bookings` (features never
import each other — roadmap rule).

### D10. Form behaviour (booking-editor.js)

- Services offered: active ones, plus the edited booking's own service. None → the dialog shows
  Notice "Make a service active before adding a booking." + "Go to Services" (`#/booking_types`).
- Date: native `input type=date`; default = `initialDate` when ≥ today else today (edit: booking's
  date); `min` = min(today, booking date). Header line "Available times" + "{60 min} · {$120|Free}".
- Times: start-time chips (Intl time), 4 columns (3 ≤ 760px), max-height 122px scrolling, selected
  chip scrolled into view, `aria-pressed`. Empty: "No open times on this date." + "Next available
  day →" (D5; none → "No available days left in the booking window."). Loading: skeleton chips;
  load failure: inline Notice "Couldn't load available times." + Try again.
- Fields: Client name, Email | Phone (required, trimmed), Notes (Optional). Deposit field
  "Deposit · {$30}" select (Not paid yet | Paid in cash) only for a new booking whose service has a
  deposit. "Email the client" Switch, new bookings only, default on, hint "Sends the booking
  confirmation."
- Submit ("Add booking" / "Save changes") disabled until a time is chosen and while saving; Cancel
  closes (new) or returns to details (edit).
- Conflict (`isSlotConflict`): remember `{date,time}`, clear the time, refetch slots, hide that
  time even if a stale cache still lists it, show `Notice` (warning, `role="alert"`) above the chips:
  "{11:45 AM} is no longer available. Choose another time. Your details are still here.", focus the
  first chip. Picking a time, date or service removes the notice. Every field keeps its value.
- Other save errors: danger `Notice` with the server message above the actions (`role="alert"`),
  fields kept, buttons re-enabled.

### D11. Details behaviour (booking-editor.js)

Identity (Avatar 44, name, email, phone, StatusBadge); `TicketCard` (warm art, service in
editorial type, "Thu, Dec 17 · 10:00 AM – 11:00 AM"); `dl`: Service price (price | Free), Payment
("{$30} · {label}" or label), Method (Cash | Card) when a payment exists, Remaining balance when the
payment is completed and smaller than the price; Notes block when present. Links: **Cancel booking**
when `holdsTime`; **Delete** unless the payment is completed. Actions when `holdsTime`: **Edit
booking** (primary unless Mark as paid is shown), **Mark as paid** (primary) when `canRecordCash`
(holds time ∧ payment pending ∧ method cash). Labels (`paymentLabel`): none → price ? "No deposit
required" : "Free"; rejected → "Failed"; refunded → "Refunded"; completed → partial ? "Deposit paid"
: "Paid"; pending → holds time ? (partial ? "Deposit unpaid" : "Unpaid") : "Not collected".
Confirm copy: Cancel — "Cancel booking?" / "This frees up the time and keeps the booking in your
records. No refund is issued." / Back · Cancel booking (danger). Delete — "Delete booking?" /
"This permanently removes the booking. This action cannot be undone." / Back · Delete booking
(danger). Cash — "Record cash payment?" / "Record {$30} received in cash?" / Back · Mark as paid.
Each confirm view starts with "**{name}** · {Thu, Dec 17}, {10:00 AM}". Success: dialog closes,
toast "Booking cancelled" / "Booking deleted" / "Cash payment recorded" / "Changes saved" /
"Booking added". Failure: danger Notice in the current view, dialog stays.

### D12. Screen state lives in the page; URL unchanged

`useBookingsScreen()` (feature hook) owns `{view, search, serviceId, status, date, page, week,
filtersOpen, highlightId, openBookingId, newOpen}` and the V8 transitions as pure reducers in
`features/bookings/lib/screenState.ts` (Jest): tab → view, page 1, clear date+status; search /
service → page 1; status → view all, page 1; date → view all, page 1, week = week of date; day
click → same as date, or reset to Upcoming when that day is already selected; Reset / Back to
upcoming / Clear filters → `resetList()` (view upcoming, clear search/service/status/date, page 1,
week = this week); chip remove → clear that filter, page 1; prev/next week → week only; Today →
day click on today; after save (`created|updated`) → reset to `upcoming` or `past` (by the saved
booking's end vs now), week = its week, `locate` = its id, then focus its row. Search is debounced
300 ms. *Rejected:* URL query state (V8 has none besides review hashes).

## API contract changes

All routes are in the admin `AuthMiddleware` group (`manage_options`, REST nonce); unauthenticated → 401/403 as today.

**`GET /bookings`** (changed)

| param | type / validation | default |
|---|---|---|
| `view` | `in:upcoming,pending,past,all` | `all` |
| `status` | nullable `in:pending,approved,rejected,cancelled,expired` (`all`/empty = none) | none |
| `search` | string, `max:200`, trimmed | `''` |
| `booking_type_id` | nullable integer ≥ 1 (unknown id → empty result, not an error) | none |
| `date` | nullable `Y-m-d` (invalid calendar date → 422) | none |
| `page` | integer ≥ 1 | 1 |
| `per_page` | integer ≥ 1; values > 100 are clamped to 100 | 10 |
| `locate` | nullable integer booking id; ignored for `view=all` or when not in the match | none |

Response `data`: `{ results: Booking[], count, total, limit, current_page, has_more, today: 'Y-m-d',
summary: { upcoming: int, today: int, pending: int, all: int } }` (`counts` removed). Each `Booking`
adds `booking_type: { id, name, duration, price, buffer_time, deposit_type, deposit_amount, active } | null`
and keeps `payment`, `start_local`, `end_local`, `start_utc`, `end_utc`.

**`GET /bookings/export`** (changed): same params as list except `page`, `per_page`, `locate`;
rows in the list's order; response `data: { filename, csv, count }`.

**`GET /bookings/schedule`** (new): `from`, `to` required `Y-m-d`, `to ≥ from`, span ≤ 42 days → else
422. Response `data: { from, to, today, days: [{ date, windows: [['HH:MM','HH:MM'], …] }],
bookings: [{ id, name, status, service: string|null, start_local, end_local, duration_minutes:int,
buffer_minutes:int }] }` — slot-holding bookings whose start falls in the range, start order.

**`GET /admin/slots`** (changed): optional `exclude_booking_id` (integer). Shape unchanged.

**`GET /admin/slots/next`** (new): `booking_type_id` (required, existing service else 404),
`after` (required `Y-m-d`), optional `exclude_booking_id` → `data: { date: 'Y-m-d' | null }`.

**`GET /bookings/{id}`, `POST /bookings`, `PUT /bookings/{id}`, `POST /bookings/{id}/mark_paid`**:
`data` embeds `booking_type` as above. `PUT` → 422 on a service change after a completed payment.

**Errors**: a slot conflict (409 from create/update, 422 "no longer available" from create) adds
`code: "slot_unavailable"` beside `message`.

## Data flow and query invalidation

| Query key | Hook | Source |
|---|---|---|
| `['bookings','list',params]` | `useBookingsList` (features/bookings/api.ts, `keepPreviousData`, refetch on focus) | `GET bookings` |
| `['bookings','schedule',from,to]` | `useWeekSchedule` | `GET bookings/schedule` |
| `['bookings','detail',id]` | `useBooking` (shared) | `GET bookings/{id}` |
| `['slots',typeId,'YYYY-MM',excludeId]` | `useSlots` (shared) | `GET admin/slots` |
| `['slots','next',typeId,after,excludeId]` | `useNextAvailableDate` (shared, on demand) | `GET admin/slots/next` |
| — | `useExportBookings` (mutation, no cache) | `GET bookings/export` |

| Mutation | Invalidates (`invalidateBookingData`) |
|---|---|
| create, update, cancel, delete, mark paid — success | `bookings` (list, schedule, detail), `slots`, `dashboard`, `clients`, `payments` |
| create/update — slot conflict | `slots` only |
| create/update — other error | nothing |

Agenda auto-refresh: `nextRefreshDelay(results, today, now)` (lib, Jest) = ms until the earliest
end of a listed session today that is still running/ahead; a timer refetches the list then, and on
`visibilitychange` to visible; focus and open dialogs are untouched (rows keyed by id).

## Component tree

```
features/bookings/index.tsx  BookingsPage
└─ PageLayout (C1) title "Bookings", tile DateTile(today), summary, preferenceRows [coastal, reduce_motion]
   actions: Button "Export CSV" (download) · Button primary "New booking" (plus)   [hidden when calendar clear]
   ├─ CalendarClear (EmptyState: calendar icon, "Your calendar is clear", Booking page · New booking)
   ├─ LoadingState / ErrorState (C1)                         [first load only]
   └─ div.sb-bookings-columns
      ├─ Panel AgendaPanel  (section aria-label "Bookings list")
      │  ├─ AgendaToolbar: FilterTabs(Upcoming | Pending + CountBadge | Past | All) · SearchField · IconButton "Filter bookings"
      │  ├─ FilterBox: Select Service · Select Status · Input[type=date] Date · Button plain "Reset"
      │  ├─ AppliedFilters: FilterChip × n
      │  ├─ AgendaList: DateHeading + AgendaRow × n   |  AgendaEmpty
      │  └─ Pagination (C1, summary prop)
      └─ Panel WeekPanel  (aside aria-label "Weekly schedule")
         ├─ WeekArt (title, total; coast art, aria-hidden image)
         ├─ WeekNav: Button plain range (calendar icon, chevron) → JumpToDateDialog · IconButton prev · Button xs "Today" · IconButton next
         ├─ TimelineAxis (aria-hidden)
         ├─ DayTrack × 7 (Tooltip C1, rail blocks)
         └─ WeekLegend
shared/booking-editor: BookingDialog · NewBookingDialog  (mounted by the page)
```

Feature components (screen-specific, `features/bookings/components/`): `AgendaToolbar`,
`FilterBox`, `AppliedFilters` (+ `FilterChip`), `AgendaList`, `DateHeading`, `AgendaRow`,
`AgendaEmpty`, `CalendarClear`, `WeekPanel`, `WeekArt`, `WeekNav`, `TimelineAxis`, `DayTrack`,
`WeekLegend`, `JumpToDateDialog`. Pure logic (`features/bookings/lib/`, Jest):
`agenda.ts` (`groupByDay`, `dayHeading`), `timeline.ts` (`timelineScale`, `blocksFor`,
`weekTitle`, `weekTotal`, `weekRange`, `weekOf`), `screenState.ts`, `pageSummary.ts`,
`refresh.ts`, `emptyState.ts` (`agendaEmptyKind`). Inventory components used unchanged: `Button`,
`IconButton`, `CountBadge`, `Avatar`, `DateTile`, `Panel`, `Select`, `Input`, `Textarea`, `Switch`,
`Skeleton`, `Tooltip`, `FormField`, `SearchField`, `FilterTabs`, `StatusBadge`, `Notice`,
`Pagination`, `EmptyState`, `NoResults`, `ErrorState`, `LoadingState`, `PageLayout`, `Dialog`,
`Toaster`. **C1 additions** (additive, justified): `Pagination` gains optional `summary?: string`
(V8 "1–6 of 10 bookings" names the item); no other shared component is added.

## Responsive behaviour (bookings.css)

| Viewport | Layout |
|---|---|
| > 1250 | columns `minmax(0,1fr) clamp(360px,32%,416px)`; row grid `88px 38px 1fr 100px minmax(60px,12%) 16px`, gap 14; tabs gap `clamp(16px,1.7vw,26px)` |
| ≤ 1250 | side column 324px; row `75 36 1fr 95 56 14`, gap 10; tab text 13px, gap 14; week-nav compact; legend 11.5px |
| 1001–1110 | search input 157px/12px; row `68 34 1fr 91 50 12`, gap 8, 13px; avatar 33px |
| ≤ 1000 | one column, week panel below the list, week art 100px tall; header actions pushed to the end |
| ≤ 782 | WP mobile: controls ≥ 40px tall (admin-responsive), dialogs `min(94vw,530px)` |
| ≤ 760 | toolbar wraps, search full width; filter box 2 columns; row `65 32 1fr 80`, price and chevron hidden, badge 10.5px; avatar 32; time chips 3 columns; ticket title full width; details `dl` 2 columns |
| ≤ 395 | row `65 1fr 77`, avatar hidden |
| height ≤ 840 | row 64px, toolbar 58px, day heading 42px, footer 47px; week art 115px; week nav 62px; legend 52px; form gap 11px |

Week panel min-height = list height for six rows + two day headings + toolbar + footer (V8
`--panel-height`) above 1000px. Page-specific breakpoints are local arbitrary variants (C1 D5).
Logical properties throughout; the chevron and the timeline (`inset-inline-start`, origin
inline-start) mirror in RTL.

## Motion

| Element | Motion | Reduced motion |
|---|---|---|
| Rail blocks | `sb-grow-bar` 400 ms `--sb-ease-emphasis`, scaleX from inline-start | none (final state) |
| Date headings | `sb-enter` 160 ms ease-out | none |
| Row / day hover background | 160 ms background transition | none |
| Row chevron | translateX(3px) + green, 200 ms | colour only |
| Block highlight | `filter: saturate(1.45) brightness(.77)`, 150 ms | instant |
| Dialogs | C1 Dialog motion | C1 kill switch |

All via C1 tokens/keyframes, gated by `prefers-reduced-motion: no-preference` and the Reduce motion
preference (C1 D7). No JS animation.

## Accessibility

- Tabs: C1 `FilterTabs` (group "Booking views", `aria-pressed`); pending counter text is part of the
  tab name ("Pending 1").
- Filter toggle: `aria-expanded` + `aria-controls`, filtered state also exposed by the chips;
  chips are buttons "Remove {label} filter"; after removing a chip focus moves to the next chip or
  the filter toggle.
- Rows: `button` with name "{9:30 AM}, {60 min}, {Jordan Ellis}, {Strategy session}, {Confirmed},
  {$120}"; date headings are `h2`; hover/focus never changes row geometry.
- Day tracks: `button aria-pressed` (selected date), `aria-label` "{Mon, Dec 14}, {3 bookings | No
  bookings | Closed}"; focus is kept on the same date across week re-renders; Tooltip (C1) shows the
  block text under the pointer ("9:30 AM – 10:30 AM · Jordan Ellis" / "15 min buffer after Jordan
  Ellis") or the day label on keyboard focus; Escape hides it; scrolling hides it.
- Highlight: hovering/focusing a row highlights its blocks and vice versa (visual only).
- `Pagination` summary is `role="status"`; header summary `aria-live="polite"` (C1); loading region
  `aria-busy`; a successful retry moves focus to the `h1` and toasts "Bookings loaded".
- Dialogs: C1 Dialog (trap, Escape, focus return to the opening row/button; if the row no longer
  exists, focus goes to the agenda panel's heading region). View switches announce the new title
  through the Dialog's polite live region. Errors use `role="alert"`.
- Colour is never the only cue: legend + text labels; buffer blocks are hatched.

## i18n

All strings `__()`/`_n()`/`sprintf()` with `'solo-booking'` and translator comments: "%d upcoming"
(`_n`), "%d today" (`_n`), "%d booking"/"%d bookings" (`_n`), "%1$d–%2$d of %3$d bookings" (`_n`
on total), "%d min", "Exported %d booking(s)" (`_n`), "%d min buffer after %s", "%s is no longer
available. …", week totals via `formatDuration`; Today/Tomorrow/Yesterday as literal translated
strings, otherwise `Intl` weekday long; sub-date `Intl` month short + day (+ year when not
`today`'s year); week range `Intl.DateTimeFormat#formatRange`; times/money via `lib/format.ts` and
`lib/money.ts` with the site locale and configured currency. Week start = WP `start_of_week`. Local
`Y-m-d` strings are formatted as wall dates (no browser-timezone shift). New PHP strings: service-lock
message; POT regenerated.

## Risks / Trade-offs

- [`all` order uses expressions → filesort] fine at solo-business volumes (indexes on `start_utc`,
  `status` exist); revisit with EXPLAIN in C12 if needed.
- [`locate` is O(1) extra COUNT] acceptable.
- [Week ≠ list window] two queries per screen; the schedule is small (≤ 7 days).
- [Concurrent edit] every write still goes through `withSlotGuard()`; UI conflict handling covers 409/422.
- [C3/C4 signatures differ from assumptions] tasks 1.0/2.0 adapt to the delivered names (C3 wins).

## Migration Plan

No schema change. Deploy = code. Rollback = revert; the removed `counts` key has no other consumer.

## Open questions

1. If C3 does not deliver `BusinessHours`/`startingIn`, C6 adds them with C3's planned names
   (default; task 1.0 checks).

## Reconciliation with CONTRACTS.md and delivered C1–C5 (task 0)

CONTRACTS.md wins where it and this design disagreed; the code follows these notes.

- `BookingDialog({ bookingId, booking?, onClose, onChanged? })` and
  `NewBookingDialog({ open, onClose, prefill?, onCreated? })` as CONTRACTS names them. D9's
  `initialDate` folds into `prefill.date` (`BookingPrefill` = name, email, phone, booking_type_id,
  date, start_time). Both dialogs also take an optional `onCloseAutoFocus` (additive) so hosts
  return focus to their own opener.
- `onChanged` receives `{ kind: 'created' | 'updated' | 'cancelled' | 'deleted' | 'paid', booking? }`.
- `invalidateBookingData` also invalidates the C4 `setup` query (first booking completes setup).
- Bookings honours `?new=1` (C4 first-booking view) by opening `NewBookingDialog`.
- C3 delivered `BusinessHours::windowsFor(Period)` and `Booking::scopeStartingIn(Period)`; the
  schedule endpoint uses both. C4 exports `useBookingPageDialogs()` from `@/shared/setup`; the
  calendar-clear "Booking page" action opens its manage view.
- Dashboard's `useBookingEditor` seam (C3) now mounts the shared dialogs; its API is unchanged.
- Avatars are seeded by the client's email (C5/C3 convention), not V8's fixed per-client colours.
- The admin localisation gains `business_tz`; `businessToday()` uses it until the list response's
  `today` arrives.
- `useNextAvailableDate` is a mutation over `queryClient.fetchQuery` on the `slotsNext` key (the
  owner asks on demand).
- `Booking::countsByStatus()` and its ModelTest were removed (the `counts` key had no other consumer).
- **C1 additions** (additive): `Pagination` `summary?` (and the bar shows on one page when a summary
  is given); `FilterTabs` items take an optional `badge` (pending `CountBadge`, part of the tab
  name); `StatusBadge` exports `statusLabel()` for row names. Tokens for agenda/timeline colours
  live in `tokens.css` under "Bookings".
- Page-specific CSS that has to beat a component's utilities (tab gap, search width, avatar and
  badge sizes, filter toggle states) is written as arbitrary-variant utilities on the element;
  the rest is in `features/bookings/bookings.css` (`@layer components`).


- No **Confirm booking** action (D1): a pending booking is a card checkout in flight; its dialog
  shows Edit booking (primary) only. The cash dialog never says "and confirm this booking".
- Time chips come from server slots (step = duration + buffer, notice, advance, time off), not
  V8's 15-minute grid.
- Editing keeps the server rule that the end derives from the service's current duration.
- No deposit/cash field when an edit changes the service (the update endpoint records no payments).
- Preview-only notes ("No emails are sent in this preview" etc.) are replaced by factual copy (D10/D11).
- Delete copy says the booking is removed permanently (V8: "from this preview").
- Week starts on the WP "Week starts on" setting (V8 hard-codes Monday; the visual fixture sets Monday).
- CSV keeps the plugin's existing 17 columns (superset of V8's 12) and filename.
- Date heading "Today" etc. use business-local dates from the server; the browser clock is not used.
- Timeline axis labels use `#647169` (V8 `#79827c`) to pass axe colour contrast.
- Day tracks keep the spec's accessible name ("Mon, Dec 14, 3 bookings") while showing "Mon 14 3";
  axe's `label-content-name-mismatch` rule skips the day tracks only (`[data-date]`).
- Week-nav previous/next are ghost icon buttons (hover shows a border, V8 a background tint).
- At 820px WordPress auto-folds its menu, so the plugin's header wraps its actions under the title
  while the static V8 page keeps the expanded menu and one row (same as every C1 screen).
- Agenda avatars use seeded tones, so colours differ from V8's hand-picked ones; the visual
  compare fixture's clock differs from V8's Dec 16, so dates and week totals differ in composites.
- Confirmation views keep the editor dialog's width (530px); V8 shrinks the dialog for them.
- A reschedule (`PUT`) to a time the business no longer offers, or onto another booking, answers
  409 `slot_unavailable` (create keeps 422 for an unoffered time).
- The cash confirmation reads "Record $10 received in cash?" with Back / Mark as paid; the dialog
  closes after any confirmed action (V8 re-renders details).

