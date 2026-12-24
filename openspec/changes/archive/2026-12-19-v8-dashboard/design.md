## Context

- `GET /dashboard` → `DashboardService::summary()` returns counts, ten upcoming rows, today's
  rows (`present()` has no email/phone/payment/buffer/UTC), seven fixed days of `trends` and
  `setup`. No owner, no business-local "now", no calendar, no arbitrary period.
- `features/dashboard/index.tsx` is one 336-line file with inline styles; `SetupChecklist.tsx`
  (inline styles) is no longer rendered (C4 deletes it).
- C2 is archived: `Support\Period` (presets `today|last_7_days|last_30_days|this_month`,
  `between`, `fromInput`, `days()`, `bounds()`, `localDay()`), `Support\Series::byDay`, scopes,
  `when`, `where_group`, `where_range`, `select_raw` are available (specs `query-builder`,
  `model-layer`, `reporting-periods`).
- C1 (v8-design-system) provides the shell, tokens, motion kill-switch, `useReducedMotion()`,
  `PageLayout`, `LayoutPreferencesMenu`, and the component inventory used below.
- `docs/redesign/CONTRACTS.md` (binding): C4 (`v8-onboarding`) makes `GET /setup` the only setup
  source, removes `setup` from `GET /dashboard`, and exports `SetupGate`, `BookingLinkTools`,
  `useOwnerState` from `@/shared/setup` (its design D4) wrapping this page. C6 supplies
  `ui/src/shared/booking-editor`; C5 `tile_color`; C8 receipt columns. C6 adds a `date` filter to `GET /bookings`, C8 a period picker
  on Payments, C9 section deep-links in Settings.
- Concept facts that differ from the audit (the concept wins): clicking a calendar day **selects**
  it and the agenda shows that day (it does not navigate); the agenda never switches to
  "tomorrow" by itself (it says "No more bookings today"); the hero skips `pending`
  bookings; the hero label for a running session is "In progress" in `preview.js` (see D11).

## Goals / Non-Goals

**Goals:** the V8 dashboard on real data with server-authoritative time, money, hours and
attention rules; business-clock correctness (minute tick, tab visibility, local midnight, DST);
all dashboard logic in pure, tested `lib/` modules; independent loading/error states per panel;
clean seams for C4/C6/C8/C9. **Non-goals:** see proposal.

## Decisions

### D1. Four small endpoints instead of one parameterised `GET /dashboard`

`GET /dashboard` (day summary), `GET /dashboard/calendar`, `GET /dashboard/day`,
`GET /dashboard/statistics`. Each has its own TanStack key, so paging the calendar or changing
the statistics period never refetches the hero/agenda, each panel can fail and retry on its own,
and each query is one model scope + one thin service method.
*Rejected:* `GET /dashboard?month=&range=&from=&to=` (every month/period change refetches and
re-renders the whole page; one failure blanks everything; cache key explodes); embedding every
booking of the month in the calendar response (payload grows with the business; only the
selected day's rows are ever shown).

### D2. The server owns "now"; the client clock is an offset from it

`/dashboard` returns `now` (UTC ISO-8601, `Y-m-d\TH:i:s\Z`), `business_tz` (IANA) and `today`
(business-local `Y-m-d`). The client stores `offset = Date.parse(now) − Date.now()` at response
time (`lib/clock.ts`: `businessNow(offset, clientNow, tz) → { ms, date, minuteOfDay }` via
`Intl.DateTimeFormat(…, { timeZone })`; no tz library). Countdowns compare **instants**
(`start_utc`/`end_utc`) so DST days and a browser in another zone are correct; local wall strings
(`start_local`) are used only for display and for "which day".
`useDashboardClock(data)` ticks with `setTimeout` to the next server-aligned minute boundary,
recomputes immediately on `visibilitychange` (visible) and `pageshow`, pauses while hidden, and
when `date` ≠ `data.today` (local midnight) invalidates `queryKeys.dashboard` and re-anchors the
calendar "today". Re-render only when the derived minute changes (a tick that changes nothing
does not re-render the page).
*Rejected:* browser time (wrong zone/DST, owner's laptop clock skew); polling the API each minute
(load for no gain); a countdown that updates every second (V8 is minute-grained and the
screen-reader contract forbids per-second chatter).

### D3. `GET /dashboard` — day summary (admin, `manage_options`)

`DashboardService::summary( ?DateTimeImmutable $now = null )`. `$now` is for tests (same
pattern as `Period::preset`).

Query params: none. Response `200 { success: true, data }`:

| Field | Type | Rule |
|---|---|---|
| `now` | string | UTC `…Z` |
| `business_tz` | string | `TimezoneService` zone name |
| `today` | string | business-local `Y-m-d` |
| `owner` | `{ name: string, business_name: string }` | `name` = option `name`, else current user `display_name`; `business_name` via `BusinessProfile::name()` |
| `today_bookings` | `DashboardBooking[]` | slot-holding bookings whose `start_utc` is inside `Period::preset('today')` bounds, `start_utc ASC`, **including finished and in-progress** (hero, agenda, summary and tour need the whole day) |
| `upcoming_bookings` | `DashboardBooking[]` | slot-holding, `start_utc >= endUtc of today`, `start_utc ASC`, limit 10 |
| `attention` | `{ total: int, items: DashboardBooking[] }` | D1 roadmap rule, see D4; items ≤ 5, `total` counts all matches before the limit |

Removed: `total_bookings`, `approved_bookings`, `pending_bookings`, `total_revenue`, `trends`, `setup` (C4's `GET /setup`). `DashboardService` no longer depends on `SetupService`.

`DashboardBooking` (also used by `/dashboard/day`): `id:int, booking_type_id:int, name:string,
email:string|null, phone:string|null, description:string|null, status:string, amount:int,
paid_amount:int` (minor units), `start_local, end_local` (`Y-m-d H:i:s` business wall),
`start_utc, end_utc` (`Y-m-d H:i:s` UTC), `service:string|null, duration:int|null` (minutes),
`buffer_minutes:int` (type's own buffer, else `buffer_after` option, via
`SlotService::bufferMinutes`), `payment: { id:int, method:string, status:string, amount:int }|null`.
This is the `Booking` shape the booking drawer already consumes plus the extras, so "View
booking" passes it to `BookingDrawer` without a second request. Eager loads `bookingType` and
`payment` (2 extra queries total). Attention items add `reason: 'pending' | 'cash_due'`.

### D4. Needs attention = roadmap D1, as one scope

`Booking::scopeNeedsAttention( QueryBuilder $q, string $nowUtc )`:

```php
$q->where_group( fn ( $g ) => $g
    ->where( 'status', BookingStatus::PENDING )                       // card checkout in flight
    ->or_where_group( fn ( $c ) => $c
        ->where( 'status', BookingStatus::APPROVED )
        ->where( 'end_utc', '<', $nowUtc )                            // appointment is over
        ->where_in( 'payment_id', Payment::query()->cashPending()->pluck( 'id' ) ) ) ); // cash not collected
```
`Payment::scopeCashPending` = `method = cash AND status = pending`. Ordered `start_utc ASC`
(oldest outstanding first), `with('bookingType','payment')`. Upcoming cash is **not** attention
(it appears under Payments → Cash to collect, C8). The only owner action is the existing
**Mark as paid** in the booking drawer; no confirm endpoint. `reason` = `pending` when status is
pending, else `cash_due`.
The pending-cash id list is bounded by what the owner has not collected; a `belongsTo`
`where_has` is not in C2's builder (only `hasMany`) and extending C2 is out of scope (same trade
as `Booking::scopeMatching`, which pre-resolves type ids). *Rejected:* a raw JOIN/EXISTS in the
service (CLAUDE.md: raw SQL only in the builder); computing attention on the client from the
other lists (it must include past days).

### D5. `GET /dashboard/calendar` (admin)

Params: `from`, `to` — `Y-m-d`, required, `from <= to`, span ≤ **42 days** (a 6-week grid).
Invalid/missing/too long → `422`. Response `data`:
`{ from, to, days: { "Y-m-d": { bookings: int, hours: [ { start: "H:i", end: "H:i" } ] } } }`
for **every** date in range (zero-filled), where `bookings` counts slot-holding bookings by local
start day and `hours` are the booking windows from `BusinessHours` (empty = closed; `end` may be
`"24:00"`). The client requests the visible grid (leading/trailing days of neighbouring months
included, V8 shows dots there) computed by `lib/calendarGrid.ts` from `weekStartsOn()`.
Implementation: `Period::between( from, to )`; `Booking::query()->holdingSlot()->startingIn( $p )
->select(['start_utc'])->get()` → `Series::byDay( $p, $rows, fn ( $b ) => $b->start_utc )`.
No sort/pagination (bounded, one value per day).

### D6. `BusinessHours` (`App/Services/BusinessHours.php`)

`windowsFor( Period $range ): array<string, array<int, array{start:string,end:string}>>`:
weekly `availability` option for the weekday (default when the option is missing = the same
default `SlotService` uses), **replaced** by `open` schedule exceptions for that local day,
overlapping/adjacent ranges merged, then `block` exceptions subtracted (a partial block splits
a window; an all-day block closes the day) — the same rules `windowsOn()` applies in the concept
and the slot generator applies to offered slots. Exceptions load once:
`ScheduleException::overlapping( ...$range->bounds() )` + `TimezoneService::splitToLocalDays`.
Notice, advance window and bookings are **not** applied (these are the hours the owner works,
not what is still offered). Output `H:i`.
*Rejected:* reusing `SlotGenerator` output (that is offered slots after notice/bookings, the
wrong question); duplicating the rules in JS (roadmap rule 4: server authoritative).
Known, listed risk: the "open overrides weekly" rule exists in `SlotService::loadExceptions` too;
a test pins both to the same fixture rather than refactoring slot generation in this change.

### D7. `GET /dashboard/day` (admin)

Param `date` (`Y-m-d`, required → `422`). Response `data: { date, bookings: DashboardBooking[] }`:
slot-holding bookings whose `start_utc` is in `Period::between( date, date )`, `start_utc ASC`,
hard `limit(200)`. Used for any selected day other than today; today is served from
`/dashboard` so the agenda and hero never disagree.

### D8. `GET /dashboard/statistics` (admin)

Params: `range` ∈ `last_7_days` (default) | `last_30_days` | `this_month` | `last_month` |
`custom`; `from`, `to` (`Y-m-d`) required when `range=custom` (or when `range` is omitted and
both are present). Unknown `range`, malformed dates, `from > to`, span > 366 days (C2
`Period::MAX_DAYS`), or `to` after business-local today → `422` with the message of the failed
rule. Response `data`:

```
{ period: { range: string, start: "Y-m-d", end: "Y-m-d", days: int },
  days:   [ { date: "Y-m-d", bookings: int, received: int } ],   // oldest first, zero-filled, received in minor units
  totals: { bookings: int, received: int } }                      // sums of days; received == sum(days.received)
```
- **New bookings** = bookings *created* in the period whose status is not `expired`
  (`Booking::scopeCreatedIn( Period )` + `scopeNotExpired`), by business-local creation day
  (`Series::byDay` on `created_at`). *Rejected:* counting every row (the existing `trends()`
  does) — abandoned card checkouts that expired would inflate "New bookings"; they are
  never real bookings (consistent with `scopeClients`).
- **Payments received** = completed payments, net of `data.amount_refunded`, by the day they
  were completed (`data.paid_at` else `updated_at`): `Payment::query()->receivedIn( $period )`
  + `Payment::completedAt()` / `keptAmount()` model methods; extracted from the old
  `DashboardService::trends()` closures unchanged. Fully refunded and failed payments are not
  `completed`, so they are excluded. C8 replaces the scope body with the `paid_at` column
  (roadmap D11) without touching callers.
- `Period` gains the preset `last_month` (first → last day of the previous business-local month).
  `DashboardService::statistics( ?string $range, ?string $from, ?string $to, ?DateTimeImmutable $now )`
  wraps `InvalidArgumentException` into `ValidationException` (422).
- Chart buckets are **not** an API concern: the client folds `days` into ≤ 8 buckets
  (`lib/buckets.ts`, V8's formula) so the breakdown dialog and charts share one dataset.

### D9. Seams for C4, C5, C6, C8, C9

- **Setup (C4)**: the page renders the established layout only and reads nothing about setup.
  It is written to be wrapped exactly as C4's D4 describes:
  `<PageLayout title summary actions={<BookingLinkTools/>…}><SetupGate>…body…</SetupGate></PageLayout>`.
  Because `@/shared/setup` does not exist yet, `features/dashboard/seams.ts` exports three
  stand-ins with C4's names and call surface: `SetupGate` (renders its children),
  `BookingLinkTools` (renders `null`) and `useOwnerState()` (`{ status:'ready', kind:'established',
  firstRun:false, header:null }`). C4 deletes the file and imports `@/shared/setup`; nothing else
  in the feature changes. The page already hides **New booking** and the Statistics preference row
  when `firstRun` (V8 `.without-records`).
  Consequence (accepted, listed in Risks): between C3 and C4 the dashboard shows no checklist and
  no Copy booking link; the two changes land back to back.
- **Booking editor (C6)**: View booking and New booking go through
  `features/dashboard/seams.ts → useBookingEditor()` which today wraps the existing
  `BookingDrawer` / `NewBookingDrawer` and, when C6 lands, `ui/src/shared/booking-editor`
  (open by booking, `onCreated`). Gap rows and the tour's "New booking" open it unprefilled
  (contract prefill carries no date).
- **Service tint (C5)**: `Avatar` seeds from `booking_type_id` now; C5 adds `tile_color` to
  `DashboardBooking` and the avatar reads it.
- **Receipts (C8)**: `Payment::scopeReceivedIn` + `completedAt()/keptAmount()` keep the JSON rule
  (`data.paid_at`, `data.amount_refunded`); C8 swaps their bodies for the new columns.
- **Links out**: `All bookings →` → `/bookings`; calendar "Edit" → `/settings?section=availability`
  (C9 reads `section`); breakdown dialog footer "Open payments" → `/payments?range=<range>[&from=&to=]`
  (C8 reads the same names). Pre-C8/C9 the extra params are ignored by the existing screens.

### D10. UI architecture (feature folder, atomic components underneath)

Page `index.tsx` only composes; every panel is a feature component; pure logic is in `lib/`;
shared presentational pieces come from C1's inventory. Only `Glints` is new shared UI.

```
features/dashboard/
  index.tsx                 PageLayout + data hooks + state selection + panels
  api.ts                    useDashboard, useDashboardCalendar, useDashboardDay, useDashboardStatistics
  seams.ts                  SetupGate, BookingLinkTools, useOwnerState, useBookingEditor stand-ins (C4/C6 replace)
  hooks/                    useDashboardClock, useStatisticsRange (URL), useDayTransition (WAAPI), useTourPlayer
  lib/                      clock, hero, agenda, openGaps, calendarGrid, period, buckets, sparkline,
                            tour, greeting, summary, relativeDay (+ *.test.ts each)
  components/
    UpNextHero/             UpNextHero, Countdown
    Agenda/                 Agenda, AgendaRow, OpenGapRow
    MonthCalendar/          MonthCalendar, CalendarGrid, DayButton, BookingHoursRow
    NeedsAttention/         NeedsAttention, AttentionRow, ResolvedState (rays)
    Statistics/             StatisticsStrip, PeriodMenu, CustomDatesDialog, BookingBars, ReceiptsSparkline, BreakdownDialog
    DayTour/                DayTourDialog, TourScene, TourCourse(Stop, Vessel), TourTransport
    DashboardSkeleton.tsx
components/atoms/Glints.tsx (shared: hero + tour scene; C4's first-booking hero reuses it)
```
Query keys (extend `lib/queryKeys.ts`): `dashboard: ['dashboard']` (prefix of all),
`dashboardSummary: ['dashboard','summary']`, `dashboardCalendar(from,to)`,
`dashboardDay(date)`, `dashboardStatistics(range,from,to)`. Statistics and calendar use
`placeholderData: keepPreviousData` so the strip/grid never flash.

**Invalidation map**

| Mutation | Invalidates |
|---|---|
| create / update / cancel / delete booking, mark paid (`features/bookings/api.ts`, already invalidates `queryKeys.dashboard`) | `['dashboard']` (summary, calendar, day, statistics — prefix match) + existing bookings/clients/payments/slots keys |
| booking-type or options save (hours, buffer, timezone) | `['dashboard']` (hours row, gaps) — add to `booking-types/api.ts` and `settings/api.ts` invalidation lists (C5/C9 keep it) |
| schedule exception create/delete | `['dashboard','calendar']` |
| window focus / reconnect | TanStack default refetch of active dashboard queries |
| local midnight / date change in clock | `['dashboard']` |
| statistics period change | none (new key) |

### D11. Behaviour specifics (all from `preview.js`, `motion.js`, `statistics.js`)

**Header.** `PageLayout title = greeting + owner first name`, `tile = DateTile(today)`,
summary live (`aria-live=polite` from `PageHeader`), actions `<BookingLinkTools/>` (C4) + **New booking**. Greeting by business-local hour:
< 12 morning, < 18 afternoon, else evening; no owner name → greeting alone. Summary
`_n('%d booking today','%d bookings today') · %s with clients` where minutes = Σ(end−start) of
`today_bookings` via `formatDuration`; none → "No bookings scheduled for today".

**Hero** (`lib/hero.ts` `selectHero(today, upcoming, nowMs)`): candidate = first **approved**
booking with `end > now` in `today_bookings` then `upcoming_bookings`. `start <= now < end` →
`active`: label **"In progress"**, countdown "{n} min left" (`ceil`), green. Else label "Up next",
countdown today: "in {n} min" (≥ 60 → "in 2h 15m" via `formatDuration`), tomorrow: "tomorrow", later:
"on {weekday, month day}"; `data-state` `imminent` (< 10 min) / `soon` (≤ 30) / `later`.
None → eyebrow "All caught up", title "No upcoming sessions", no buttons. Name in editorial font,
`time – time` (start's AM/PM omitted when same period, as V8) + service. **View booking** opens
`BookingDrawer`. **Play my day** hidden when today has no bookings; label "Preview my day"
when motion is reduced (V8 `syncMotion`). Glints layer + shimmer on first paint / hover / focus
(`shining` 3.7 s), skipped when reduced.

**Agenda** (`lib/agenda.ts`, `lib/openGaps.ts`): selected day = today → today's bookings with
`start > now` excluding the hero ("Later today"); other day → all its rows (title =
`Intl` "Thu, Dec 17"). Rows: time + duration, `Avatar`, name + service, `StatusBadge`
(`pending` amber "Pending", `approved` green "Confirmed"), price or "Free", chevron → drawer.
**Open-gap row** between consecutive rows: `free = next.start − (prev.end + prev.buffer_minutes)`;
shown when `free >= 15` min (`MIN_OPEN_GAP_MINUTES`): "+ 1h 30m open" and, when wide, "· 11:30 AM –
1:00 PM" (window = prev.end + buffer … next.start); it opens New booking. Like V8 there is no gap row before the first listed row. Empty: "No more bookings
today" / "No bookings for this day". Day change animates titles/rows (stagger ≤ 5 × 25 ms, 215 ms).

**Calendar** (`lib/calendarGrid.ts`): month label via `Intl`; weekday header from `Intl`
`weekday:'short'` cut to 2 graphemes; weeks start on `weekStartsOn()`; 5 or 6 rows. Day button:
`aria-pressed` = selected, label "Thu, Dec 17, 2 bookings" / "Closed" / "No bookings", dot when
`bookings > 0`, `actual` ring/fill for today, `off` when `hours` is empty, `faint` outside the month;
hover/focus `Tooltip` with the same text; Today = month + selection reset to today; prev/next move
the month (selection stays unless Today). Footer row "Booking hours {9:00 AM – 5:00 PM}" for the
selected day ("Closed" when empty, "Midnight" for `24:00`) + **Edit**. Month change slides
(±12 px, 215 ms) and the selection ring travels between cells (220 ms, WAAPI). Calendar error →
inline `Notice` with Retry inside the panel; dots/hours absent but navigation still works.

**Needs attention**: heading + `CountBadge(total)`; rows `Avatar`, name, "Tomorrow at 10:00 AM" /
"Yesterday at 3:00 PM" (`Intl.RelativeTimeFormat` numeric auto + time), badge: `pending` →
"Pending", `cash_due` → "Payment due"; click → `BookingDrawer` (Mark as paid lives there). More than five matches show the oldest five and the count in the badge; the list re-fills after each clear. Zero items → resolved state: check heading
"All caught up", "No bookings need your attention."; when `total` drops to 0 during this session
(after a mutation) the ray burst plays (10 rays, 550 ms) and focus stays on the panel; announced
via `role="status"`.

**Statistics**: `?range=&from=&to=` in the hash-route query (`useStatisticsRange`); default
`last_7_days` omitted; unknown/invalid combination → default (V8). Period `Menu` (Last 7 days,
Last 30 days, This month, Last month, Custom dates ✓ on current) with `aria-label` "Statistics
range, {name}, {dates}"; custom → `Dialog sm` with From/Through `Input type=date`, `max` = today,
inline error "Choose an end date on or after the start date.", server 422 shown inline. Dates
label `Intl.DateTimeFormat.formatRange` ("Dec 10 – 16"). Totals: new bookings (count) and
payments received (`formatMoney`, currency option). `BookingBars` (≤ 8 buckets, last bar
emphasised), `ReceiptsSparkline` (smooth path + points, gradient fill); pointer hover → `Tooltip`
"{dates} {n} bookings · {money}" (pointer only; charts are `aria-hidden`, the breakdown is the
accessible equivalent); chart click / **View breakdown** → `BreakdownDialog`: table Day · New
bookings · Received with a Total footer, note "Bookings count when created. Payments count when
received, after refunds." and link "Open payments". Single-day period collapses the charts
(`single-day`). Preference `statistics = off` removes the strip; `section_icons = off` removes
heading/period icons (`data-sb-icons`).

**Play my day** (`lib/tour.ts` `buildStops`): `today_bookings` sorted by start + open gaps by the
same `openGaps` rule (so it matches the agenda). Dialog (width `min(884px, 89vw)`), header
"Wednesday, December 16" + summary + close; scene (coast art, `--warmth` ramps with progress,
glints) with time range, name (editorial), service or "Time available for a booking", action
"View booking →" / "+ New booking"; course = SVG sea line + progress trail + sailing boat + stop
buttons (`aria-label` "9:30 AM, Jordan Ellis" / "1h 30m open", `aria-pressed`); transport:
"1 of 7", Previous / Play-Pause-Replay / Next, key hint. Auto-advance every 3 400 ms; stops at
the end ("Replay"); pauses on action click, dialog blur to drawer, tab hidden, close. `←/→/Home/End`
navigate (focus follows when a stop is focused). Reduced motion: no auto-play, play button hidden,
initial focus on Close, no boat sway/story slide. Close/Esc/overlay click return focus to **Play
my day**.

**States**: pending → `LoadingState "Loading dashboard…"` + `DashboardSkeleton` (art block,
heading bar, six row skeletons, right-column panel; `loading.png`); error → `ErrorState`
"We couldn't load your dashboard" / "Check your connection and try again. Your saved data is
unchanged." / **Try again**; after a successful retry: toast "Dashboard loaded" and focus the
`h1` (`tabIndex=-1`). V8's review-only "Show loaded page" button is not shipped.

### D12. Responsive (viewport `max-width`, C1 tokens; V8 `style.css`, `motion.css`)

| Breakpoint | Behaviour |
|---|---|
| ≥ 1351 | two columns `minmax(0,1fr) clamp(348px,30%,400px)`, gap 22, panel padding 23×26, hero 28×32, booking row grid with avatar + price |
| ≤ 1350 | gutter 17, panel inline padding 20, row grid `82px 37px 1fr 92px 55px 14px`, stats gap 24 / padding 26 |
| 1001–1150 | hero art fades under a left gradient (`#fcf4e7 20% → transparent 68%`) |
| ≤ 1200 | right column 310px, panel inline padding 16, row grid `83px 1fr 92px 14px` (avatar and price hidden), hero info single line, review row chevron hidden, stats micro charts 65px and **View breakdown** becomes a circular icon button |
| ≤ 1100 | hero info becomes a 2-col grid, hero block padding 16, gradient 18/35/65% |
| ≤ 1000 | single column in order hero → agenda → calendar → attention → stats; header wraps; stats grid `1fr 1fr 1fr auto`, micro charts hidden |
| ≤ 782 | workspace margin 14px; every control ≥ 40px tall (admin-responsive rule); drawers full width |
| ≤ 600 | stats grid `1fr 1fr`, gap 12 |
| max-height 840 | compact paddings/row heights (`short` variant from C1) |
| Tour ≤ 950 / ≤ 730 | scene padding 30/20, title 32px, break labels and key hint hidden, stat summary hidden at ≤ 730 |

No horizontal page scroll at ≥ 390px; long translated labels truncate with ellipsis in rows and
wrap in headings.

### D13. Motion and reduced motion

Animations: hero glints, shimmer, month slide, selection travel, agenda stagger, attention
rays, tour boat/story/warmth, dialog unfold (C1 `Dialog`). All JS animations call
`useReducedMotion()` (OS setting OR preference) and no-op; CSS ones sit under C1's kill-switch
(`@media (prefers-reduced-motion: reduce)` and `[data-sb-motion=reduce]`). The countdown is plain
text and always readable. No animation runs while `document.hidden`.

### D14. Accessibility and i18n

- Landmarks: panels are `<section aria-labelledby>`; hero region `aria-live=polite aria-atomic`
  with the countdown `aria-live=off` (no per-minute announcements); header summary polite.
- Day grid: buttons with full labels, `aria-pressed`, tooltips on focus (Esc dismisses); Tab order
  follows DOM (no roving; V8 parity). Period `Menu` supports arrows/Esc and returns focus to its
  trigger. Dialogs trap focus, Esc closes, focus returns to the opener (Radix). Tour stops are
  buttons, boat/glints `aria-hidden`.
- Strings via `@wordpress/i18n` with translator comments; plurals with `_n`; dates/times/currency
  with `Intl` (site locale, `business_tz`, currency option); relative days with
  `Intl.RelativeTimeFormat`; logical CSS properties; directional chevrons mirror in RTL; artwork
  decorative (`aria-hidden`, empty alt).

## API contract summary

| Endpoint | Auth | Params | Errors |
|---|---|---|---|
| `GET /dashboard` | `manage_options` | — | 403 |
| `GET /dashboard/calendar` | same | `from`, `to` (`Y-m-d`, span ≤ 42 d) | 403, 422 |
| `GET /dashboard/day` | same | `date` | 403, 422 |
| `GET /dashboard/statistics` | same | `range`, `from`, `to` | 403, 422 |

No list is paginated (bounded by design: one day, ≤ 10, ≤ 5, ≤ 42 / ≤ 366 days), so `per_page`
does not apply; `/dashboard/day` caps at 200 rows.

## Risks / Trade-offs

- [Clock skew / sleeping laptop] → offset is recomputed on every refetch and on visibility;
  ticks align to elapsed time, skipped minutes are never replayed.
- [Spring-forward/fall-back day] → instants everywhere; Jest cases with a fixed DST day and an
  integration test for `today` bounds (23h/25h).
- [Checklist and booking link absent between C3 and C4] → land back to back; the existing
  `admin-get-started` e2e and the dashboard half of `SetupChecklistTest` are parked until C4.
- [C4 renames seams] → names are C4's (D4) and the stand-ins mirror them.
- [`BusinessHours` and `SlotService` rule drift] → shared-fixture test (D6).
- [Attention id list from `Payment`] → bounded by uncollected cash; revisit when C2 gains
  `belongsTo` `where_has`.
- [Removing `trends`/counts from `/dashboard`] → admin-only REST, sole consumer is this screen;
  spec updated; no external contract.

## Migration Plan

No schema or option change; deploy = code. Rollback = revert the change (old `/dashboard` shape
returns with it).

## Open questions (defaults proposed)

1. Hero label for a running session: **"In progress"** (resolved by the lead; matches `preview.js`,
   `docs/redesign/CONTRACTS.md`).
2. **View breakdown**: resolved as the V8 daily dialog plus an "Open payments" link.
3. C6 prefill contract resolved: `NewBookingDialog` prefill carries optional `date` / `start_time`;
   until C6 lands `seams.ts` accepts them and opens the existing `NewBookingDrawer`.

## Reconciliation with docs/redesign/CONTRACTS.md (task 0)

`GET /setup` (C4) is the only setup source and `/dashboard` carries none; C4's `SetupGate` wraps
this page; the legacy checklist is no longer rendered here (C4 removes its requirement); copy-link
tools, tile colours (C5 `tile_color`) and payment columns (C8) keep their documented stand-ins.

## Known deviations from V8

- Seeded fixture data differs from the concept's numbers (e.g. "18 new bookings · $210");
  layout, states and copy match.
- "in 2h 15m" instead of the concept's raw "in 135 min" for waits ≥ 60 minutes.
- Open-gap rows subtract the previous booking's buffer and need ≥ 15 free minutes (concept: any
  positive gap, no buffer).
- Selected-day agenda rows for days other than today come from `GET /dashboard/day`, not a
  client fixture.
- Chart tooltips are pointer-only; the breakdown dialog is the keyboard/screen-reader equivalent.
- Gap click opens New booking; the date/start-time prefill is honoured once C6's editor lands (the stand-in drawer ignores it).
- Copy booking link, its chevron and clipboard fallback arrive with C4's `BookingLinkTools`.
- Buffer-aware open gaps are deliberate: the agenda shows truly bookable time ("1h 25m" where the
  concept's fixture says "1h 30m" because a 5-minute buffer is subtracted).
- Hero countdown, dates and totals in the compare composites differ from the concept's static
  fixture because the plugin runs on the real server clock and seed data; copy and layout match.
- Calendar day selection travel is a colour/background transition, not the concept's WAAPI slide.
- The WordPress admin menu auto-folds at 820px in the plugin; the concept keeps it expanded.
- Loading shows an announced (screen-reader) "Loading dashboard…" status instead of the concept's
  visible note and "Show loaded page" preview control; the error state matches (alert glyph, panel,
  display title) and header actions are hidden while loading/failed, as in V8.
- Adjacent-month calendar days stay faint as in V8 (below 4.5:1); the axe e2e excludes the calendar
  day buttons for that reason only.
- "View breakdown" carries the date range in its accessible name ("View breakdown, Dec 13 – 19").
- Money in the admin drops `.00` for whole amounts ("$150"), keeping "$12.50" (plugin-wide).
- Layout-preferences button sits before the action buttons on every screen (C1 PageHeader).
- Countdowns, durations and gaps come from `start_utc`/`end_utc` against the server-anchored instant, so DST days are exact; wall-clock strings are display-only.
- Weekday header shows two characters of the locale's short weekday (not hard-coded `Mo Tu`).
- Calendar hours are the owner's business hours; notice/advance limits are not shown.
- Avatar tints come from the booking type id until C5's `tile_color`.
- Top-bar variant, plugin-bar stats placement and review-only "Show loaded page" are not built.

## Follow-ups for C12

- `BusinessHours` and `SlotService`/`SlotGenerator` both project weekly hours + schedule exceptions (and the 09:00–21:00 default). The slot path subtracts blocks as buffered booked ranges and feeds raw availability into the generator, so folding it onto `BusinessHours` is not a clean extraction; unify them in C12.
- Admin money assumes two minor digits for every currency (zero-decimal currencies like JPY are stored and shown ÷100) — a plugin-wide, pre-existing assumption.
