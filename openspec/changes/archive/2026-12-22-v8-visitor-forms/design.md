## Context

- Mount today: `frontend.tsx` attaches a **closed** shadow root to `#solo-booking`, renders the
  React app, then appends `<link href="{plugin_url}build/frontend.css">` (unversioned, after the
  content → FOUC) and wraps everything in a Tailwind `max-w-lg` card. Tailwind utilities are rem
  based and the root does not stop inheritance, so theme CSS on `html`/ancestors changes the form
  (audit §9). C1 D11 moves the visitor to its own `frontend.css` entry (full Tailwind + tokens),
  look unchanged, with a regression baseline; C10 replaces that interim entry.
- Logic today: `components/BookingForm.tsx` (410 lines) owns state, validation, submission, 409
  recovery, payment choice and Stripe hand-off in one component; `SchedulePicker.tsx` fetches one
  business month at a time (`GET bookings/slots?type&month&year` → `{ 'Y-m-d': ['HH:mm:ss-HH:mm:ss'] }`,
  business-local) and renders react-day-picker; `ManageBooking.tsx` handles `?sb_manage`.
  Pure helpers worth keeping: `lib/timezone.ts` (`wallTimeToInstant`, zone labels, timezone mode),
  `lib/locale.ts` (locale, `formatMoney`, `formatInstant`), `lib/payments.ts`
  (`availablePaymentMethods`), `lib/manage.ts` (`manageTimes`, token parsing), `@/lib/money`
  (`depositCents`).
- Server facts the UI must respect: slots already exclude min notice / max advance / buffers /
  time off; `POST bookings/book` → 409 slot taken, 422 validation/"slot not offered"; card
  bookings are `pending` until the Stripe webhook approves them (D1); cash and free bookings are
  `approved` at once; manage tokens are HMAC links (`ManageLinks`), the seed is created lazily on
  first `token()` call; `GET manage/{token}` is rate-limited 60/min, slots 60/min.
- C11 (authored) fixes the config seam: `soloBooking.design` + `data-design` on the mount,
  resolved by `BookingForm::design(?string $override)` using `Enums/FormDesign` (C9). C9 owns
  `form_design`, `Enums/FormDesign` and `ui/src/lib/formDesigns.ts`.

## Goals / Non-Goals

**Goals:** V8 visuals and behaviour for three designs from one flow; the form looks identical on
any theme; every V8 state backed by real server data; small, findable modules (flow logic pure +
tested, presentational components, design shells that only arrange them).

**Non-Goals:** design selector (C9), embed attributes / block preview (C11), self-reschedule,
anything concept-only (proposal Non-goals).

## Decisions

### D1. Architecture: pure flow + hooks, atomic components, design shells

```
ui/src/frontend/
  frontend.tsx            mount only (shadow root, stylesheet gate, QueryClientProvider, <App/>)
  App.tsx                 token ? <ManageBooking/> : <BookingForm/>
  config.ts               readConfig(mount) → VisitorConfig (typed; design validated)
  types.ts                ServiceOption, SlotRecord, BookResult, ManagedBooking, FlowState …
  api/
    client.ts             fetch wrappers: getServices, getSlotMonth, submitBooking, getManaged,
                          cancelManaged, refreshNonce (moved from lib/api.ts + lib/manage.ts call())
    queries.ts            visitorKeys + useServices, useAvailability, useManagedBooking,
                          useCancelBooking
  flow/                   pure, Jest-tested, no React/DOM
    machine.ts            reducer(state, event) + initialState(opts)
    slots.ts              toRecords, groupByLocalDate, monthWindow, weekWindow, adjacentDates,
                          nextDaySuggestion, dayPeriod
    zones.ts              zoneOptions, offsetLabel, defaultHour12, cityName
    billing.ts            payable, offeredMethods, billText, submitLabel, paidLine
    validation.ts         validateDetails, FIELD_ORDER
    ics.ts                buildIcs
    reconcile.ts          waitForApproval(fetchStatus, { attempts, intervalMs, sleep })
    owner.ts              firstName, bookWithHeading
  hooks/
    useBookingFlow.ts     binds reducer + queries + submission + reconciliation
    useStepFocus.ts       focus/scroll management on step change
  components/
    atoms/                Icon, Button, Spinner, BrandMark, ServiceMark, Skeleton
    molecules/            Field, ServiceCard, StepProgress, Summary, InfoNotice, MessageState,
                          MonthGrid, WeekStrip, SlotList, ZonePicker, HourCycleToggle,
                          PaymentChoice, BillLine
    organisms/            ServiceList, SchedulePicker, StripeCheckout
  views/                  one per step, props only: ServicesView, TimeView, DetailsView,
                          CardView, ConfirmationScreen, ManageBooking, LoadingView, LoadErrorView,
                          NoServicesView, BookingForm (step → view, wrapped in the design shell)
  designs/
    types.ts              DesignSpec
    index.ts              DESIGNS registry { coast, bloom, tempo }
    coast/ CoastShell.tsx coast.css
    bloom/ BloomShell.tsx bloom.css
    tempo/ TempoShell.tsx tempo.css
  styles/
    index.css             @layer order + imports (tokens, base, components, designs)
    tokens.css            visitor tokens on .container (see D5)
    base.css              boundary, reset, typography, focus, motion
  lib/                    kept: timezone.ts, locale.ts, payments.ts, manage.ts (+ tests)
```

Each component's CSS sits next to it (`ServiceCard.tsx` + `ServiceCard.css`) and is imported by
it; webpack extracts all of it into `build/frontend.css`. Rules for contributors (README in
`ui/src/frontend/`): views never fetch; components never read config/globals; designs never
contain business rules; flow/ has no React.

`DesignSpec` is the only thing that differs per design:

```ts
interface DesignSpec {
  id: 'coast' | 'bloom' | 'tempo';
  Shell: ComponentType< ShellProps >;      // frame, header/side panel, compact summary slot
  opensOnFirstService: boolean;            // tempo: true
  schedule: 'month' | 'week';              // tempo: week
  showSteps: boolean;                      // coast: true (only when >1 service)
  servicesHeading: () => string;           // "Choose a service" | "Book a session"
  timeHeading: () => string;               // "Choose a date & time" | "Book a time" (tempo)
  markStyle: 'geometric' | 'botanical';    // bloom: botanical
  serviceArrow: 'chevron' | 'arrow';       // bloom: arrow
}
```

*Rejected:* three components each owning state (forks validation/checkout — explicitly forbidden
by the handoff); XState (new dependency for ~12 states a reducer covers); keeping one
`BookingForm.tsx` with design `if`s (the 410-line file is already the maintenance problem).
File names `BookingForm`, `SchedulePicker`, `ConfirmationScreen`, `ManageBooking`,
`StripeCheckout` are kept as the handoff refers to them.

### D2. Flow state machine

State: `{ step, serviceId, date (local display date), slot (SlotRecord|null), fields, method,
errors, notice, zone, hour12, submitting, booking (BookResult|null), payError }`.
Steps: `loading | loadError | noServices | services | time | details | card | confirming |
success | processing | failed`. Manage (`manage | cancelConfirm | cancelled`) is a separate
reducer in `views/ManageBooking` (also reachable from `success`).

| Event | Effect |
|---|---|
| `SERVICES_LOADED(list)` | 0 → `noServices`; 1 → choose it (`time`); `opensOnFirstService` → choose first (`time`); else `services` |
| `SERVICES_FAILED` / `RETRY` | `loadError` / `loading` |
| `CHOOSE_SERVICE(id)` | `time`; clears date, slot, notice, errors; keeps fields; method = first offered |
| `OPEN_SERVICES` | `services`; clears service/slot (only when >1 service) |
| `AVAILABILITY(first local date)` | sets `date` when unset or no longer available |
| `PICK_DATE(d)` | `date = d`, clears notice |
| `PICK_SLOT(record)` | `details`, `slot = record`, notice cleared |
| `OPEN_TIME` | `time`, slot cleared, fields kept |
| `SET_FIELD(k,v)` | updates field, clears that field's error |
| `SET_METHOD(m)` | method |
| `SET_ZONE(z)` / `SET_HOUR12(b)` | display only; date remapped (D4) |
| `SUBMIT` | invalid → errors (focus first invalid); valid → `submitting = true` |
| `CONFLICT` (409) | `time`, slot cleared, date kept if still available, notice = conflict copy, fields kept |
| `REJECTED(msg)` (422) | stays `details`, `errors.form = msg`; slots refetched |
| `SUBMIT_FAILED(msg?)` | stays `details`, `errors.form = msg ‖ generic` |
| `BOOKED(result)` | `client_secret` → `card`; else `status === approved` → `success`; else `failed` |
| `PAY_FAILED(msg)` | stays `card`, `payError = msg` |
| `PAID` | `confirming` |
| `RECONCILED(status)` | `approved` → `success`; `pending` → `processing`; other → `failed` |
| `RESTART` | initial state with services kept (auto-choose rules re-applied), fields cleared |

Double submission: `submitting` disables the submit/pay button **and** `useBookingFlow` holds a
synchronous `useRef` latch released only when the request settles (state updates are async; a
fast double click must not send two requests). Stripe pay button uses the same latch.

### D3. Design resolution (seam shared with C11)

`BookingForm::design( ?string $override = null ): string` =
`FormDesign::sanitize( $override ) ?? FormDesign::sanitize( Option::get( 'form_design' ) ) ?? FormDesign::FALLBACK`.
C10 calls it with `null`; C11 passes the block/shortcode attribute. `Enums/FormDesign` is C9's;
if C9 has not landed it when C10 starts, C10 adds it exactly as C11 D3 specifies (`COAST`,
`BLOOM`, `TEMPO`, `FALLBACK`, `all()`, `sanitize()`) and C9 reuses it. Output:
`soloBooking.design` and `<div id="solo-booking" data-design="coast"></div>` (`esc_attr`).
Front end `config.ts`: `mount.dataset.design` → `soloBooking.design` → `'coast'`, each checked
against `FORM_DESIGNS` values from `ui/src/lib/formDesigns.ts` (C9). URL parameters are never
read; no visitor-facing selector exists.

### D4. Availability model and time zones

- **Slot record** (`flow/slots.ts`): `{ businessDate: 'Y-m-d', startTime: 'HH:mm:ss-HH:mm:ss'
  (submitted verbatim as start_time), startMs, endMs }`; instants via
  `wallTimeToInstant(date, from|to, business_tz)`; an end at `00:00:00` is the next day. The end
  never comes from client duration math.
- **Display grouping**: `groupByLocalDate(records, zone)` → ordered `Map<localDate, record[]>`
  using `Intl` date parts in the display zone. The month grid, week strip, slot list and next-day
  suggestion all read this one map.
- **Fetching** (`useAvailability(serviceId)`): business months from business-today to
  business-today + `max_advance` days. Months load in order, one at a time, until a month with
  slots is found (bounded by the window, so ≤ 2 requests for the 30-day default); the month after
  the last loaded one is prefetched so dates that shift across a month edge in the display zone
  are complete. "Later" beyond loaded data loads the next month(s) until a date is found or the
  window is exhausted. `exhausted && no records` → **No times available**.
- **Initial date** = first local date with slots. **Zone change**: new date = the local date of
  the previously selected date's first slot in the new zone if present, else the first date
  (V8 `stamp(ms, tz)`). Changing the zone never changes the submitted `date`/`start_time`.
- **Zone list** (`zoneOptions`): business zone (suffix "Business time"), browser zone ("Your
  time"), then `America/Los_Angeles, America/New_York, Europe/London, Europe/Paris, Asia/Dhaka,
  Asia/Tokyo, Australia/Sydney, UTC` (V8 list), de-duplicated, invalid zones dropped
  (`safeTimeZone`). The closed control shows `{city} ({GMT offset})`, offset from
  `Intl.DateTimeFormat(locale,{timeZoneName:'shortOffset'})` at the selected date's first slot.
  Initial zone = existing `displayTimeZone()` (timezone_mode). Fixed offsets (`+05:30`) render as
  `UTC+05:30`.
- **Both times**: when the display zone's wall time differs from the business zone, the summary
  shows a second line `{short date} · {time} in {business city}` (V8).
- **12h/24h**: segmented toggle `12h | 24h` (`aria-pressed`); default from the locale's
  `hourCycle` (h23/h24 → 24h, so German pages default to 24-hour). Session-only, not stored.
- **Grid week start**: month grid starts on `start_of_week` (existing requirement) — V8's fixed
  Monday is a deviation. **Week strip**: 7 consecutive dates in chunks from the first available
  date (V8 behaviour), arrows move to the previous/next chunk that has a date.
- **Day periods**: when a date has > 8 times, "Morning" (< 12:00), "Afternoon" (< 17:00),
  "Evening" labels in the display zone. **Next-day suggestion**: when a date has < 4 times and a
  later date exists, show that date's first 4 times with **View all**.
*Rejected:* a new range endpoint (`slots?from&to`) — more server surface for what two month
calls already give; fetching every month of the window up front (up to 13 requests vs the 60/min
limit).

### D5. Isolation and stylesheet (D9 of the roadmap)

- Shadow root stays `closed` in production (`open` in development as today).
- Inside the root: `<link rel="stylesheet" href="{style_url}">` is appended **before**
  `<div class="container" hidden>`; `hidden` is removed on the link's `load` or `error` or after
  3000 ms, whichever comes first (no FOUC, never stuck). `style_url` is a new config key: the
  versioned `build/frontend.css?ver={asset version}` URL (fixes stale CSS after updates).
- `.container { all: initial; display: block; container: solo / inline-size; unicode-bidi:
  isolate; text-align: start; -webkit-text-size-adjust: 100%; text-size-adjust: 100%; color-scheme:
  light }`. `all` resets every inherited property except `direction` (and custom properties), so
  the page's `dir` still applies (D8) — V8's `direction: ltr` is **not** copied.
- **px only** (no `rem`/`em` for sizes), so `html { font-size }` cannot scale the form.
- **Tokens** live on `.container` and `.app.{design}` inside the shadow root
  (`--ink --soft --line --accent --wash --paper --round --pad --tone --pen`, font stacks
  `--font-ui: SoloInter, Arial, sans-serif`, `--font-display: SoloCardo, Georgia, serif`, motion
  durations). Nothing reads a custom property defined outside the shadow root (a theme rule like
  `#solo-booking { --sb-color-text: red }` therefore has no effect). Values shared with the admin
  design system (font family names, motion durations/easings, focus outline width) are asserted
  equal to `ui/src/design-system/tokens.css` by a Jest parity test — one source of truth without
  a runtime dependency on host-level variables.
- **Cascade layers** in the shadow stylesheet: `@layer reset, base, components, designs;` declared
  first in `styles/index.css`, so per-design overrides win regardless of import order and no
  `!important` is needed except in the reduced-motion kill switch (same rule as C1 D7) and
  `[hidden]{display:none!important}`.
- Class names follow V8 (`.app`, `.frame`, `.service`, `.slots` …), unprefixed: the closed shadow
  root makes collisions impossible and 1:1 naming keeps the port reviewable against `visitor.css`.
- Removed from the visitor bundle: Tailwind (`@import "tailwindcss"`), the `:host` `@property`
  fallbacks, `react-day-picker`, `date-fns`, `react-icons` (inline SVG `Icon` atom with V8 glyph
  paths).
- Fonts: C1's `solo-booking-fonts` stylesheet (document scope, `SoloInter`, `SoloCardo`). Artwork:
  C1's `design-system/assets/coast.webp` (+ `coast.png` via `image-set`), referenced from
  `coast.css` so webpack emits a hashed URL.
*Rejected:* `adoptedStyleSheets` with raw CSS imports (needs a webpack loader change and a
fallback path anyway); one design per stylesheet file loaded on demand (≈ 6 KB saving, adds a
second gate); keeping Tailwind with a px theme (preflight + utilities ≈ 50 KB, still rem-based
plugins, and per-design overrides become class soup).

### D6. Booking response, reconciliation and calendar export

- `POST bookings/book` 201 `data` adds `status`, `manage_token`, `start_utc`, `end_utc` (API
  section). The controller re-reads the booking (`Booking::findOrFail($id)`) before
  `ManageLinks::token()` so a seed already written by `booking_created` mail listeners is reused
  and never replaced — the emailed link and the returned token are identical (integration test).
- Disclosure: the token goes only to the request that created the booking (same principal that
  receives the confirmation email). It already grants nothing beyond view/cancel of that booking,
  under the owner's cancellation rules.
- Cash / free: `status === 'approved'` → success immediately. Card: after
  `stripe.confirmPayment({ redirect: 'if_required' })` resolves without error, `confirming` polls
  `GET manage/{token}` every 1500 ms, at most 8 times (`flow/reconcile.ts`, injected sleep for
  tests): `approved` → success; still `pending` → `processing` ("Payment received" pending
  webhook); `cancelled`/`expired` → `failed`. A network error during polling counts as an attempt.
- Redirect: when `redirect_url` is configured (already restricted to this site) and the status is
  `approved`, the browser goes there instead of showing the success view (existing behaviour).
  `processing`/`failed` never redirect.
- `.ics` (`flow/ics.ts`): `VCALENDAR`/`VEVENT` with `UID:booking-{id}@{site host}`, `DTSTAMP`,
  `DTSTART`/`DTEND` as UTC (`…Z`) from `start_utc`/`end_utc`, `SUMMARY` "{service} with
  {business}", RFC 5545 escaping (`\\ ; , \n`) and 75-octet line folding, CRLF; downloaded as
  `appointment.ics` through a Blob URL revoked after 1 s.
*Rejected:* new public `GET bookings/{id}/status` (needs its own auth scheme; enumeration risk);
trusting Stripe's client-side `paymentIntent.status` (webhook may still reject a mismatched
amount — D1 says the server decides); computing UTC instants client-side for the `.ics` (DST
edge cases the server already solved).

### D7. Card step

`views/CardView` = V8 checkout summary (name · email; Service total; Due at your appointment
when > 0; **Due now**) + existing `StripeCheckout` restyled (Stripe `appearance` variables mapped
from the design tokens: `colorPrimary` = `--accent`, `fontFamily` system stack because Stripe's
iframe cannot see `SoloInter`, `borderRadius` 9px). Pay button "Pay {amount}" with lock icon,
busy "Processing…", then "Confirming…" while reconciling. A Stripe error shows `InfoNotice`
(role=alert) with Stripe's localized message and the button becomes "Retry {amount}". The card
step has **no back link** (the booking already holds the slot; returning to details and choosing
cash would 409 against the customer's own hold) — existing requirement "Card payment can always
be completed" kept; listed deviation.

### D8. Owner identity and marks

Config adds `owner_name` (`Option name`) and `bio` (`Option bio`), both plain text. Coast heading:
`sprintf( __( 'Book with %s' ), firstName(owner_name) )` where `firstName` = first
whitespace-separated token; empty owner name → "Book an appointment". Bloom subtitle "With
{owner_name}" (hidden when empty). Tempo header shows `owner_name` (hidden ≤630). Brand row =
`BrandMark` (design-specific decorative SVG) + `business_name`. Service marks: `ServiceMark`
picks shape and tone by `(Number(id) - 1) mod 4` (non-numeric ids hash to 0–3), geometric set for
Coast/Tempo, botanical for Bloom (V8 `motif()` paths); `aria-hidden`, labels carry meaning.

### D9. Data fetching

`@tanstack/react-query` is added to the visitor bundle (already a plugin dependency, ~12 KB gz):
a module-level `QueryClient` with `retry: 1`, `staleTime: 60_000`, `refetchOnWindowFocus: false`.
It gives per-month caching, request de-duplication across grid/strip/suggestions, invalidation
after conflicts and a single retry path for load errors. *Rejected:* extending the hand-rolled
`useMonthlySlots` (would re-implement cache, de-dupe and invalidation).

## API contract changes

| Surface | Change |
|---|---|
| `POST /solo-booking/v1/bookings/book` (public, nonce + rate limit) | Request unchanged: `booking_type_id` (int), `date` (Y-m-d, business-local), `start_time` (`HH:mm:ss-HH:mm:ss`, business-local), `name` (≤150), `phone` (≤30), `email` (≤254), `description` (optional), `payment_method` (`stripe`\|`cash`\|null), `customer_tz` (IANA, optional). Response 201 `data`: `booking_id:int`, `client_secret:string\|null` (existing) **+** `status:'approved'\|'pending'`, `manage_token:string`, `start_utc:string` (ISO 8601 `YYYY-MM-DDTHH:MM:SSZ`), `end_utc:string`. Errors unchanged (409, 422, 429). |
| `GET /solo-booking/v1/manage/{token}` | `data` **+** `amount:int` (booking price, minor units), `paid_amount:int` (minor units), `payment_method:'cash'\|'stripe'\|null` (from the linked payment). Existing fields unchanged. |
| `soloBooking` (shortcode/block localized config) | **+** `design:'coast'\|'bloom'\|'tempo'` (always set), `owner_name:string`, `bio:string`, `max_advance:int` (days, ≥ 0), `style_url:string`. Existing keys unchanged; `plugin_url` kept for other assets. |
| Mount markup | `<div id="solo-booking" data-design="{design}"></div>` |

No new routes, options, tables or transients; no sorting/pagination (no lists).

## Data flow and query invalidation

Query keys (`api/queries.ts`, `visitorKeys`):
`['visitor','services']`, `['visitor','slots', serviceId, 'YYYY-MM']`, `['visitor','manage', token]`.

| Trigger | Invalidate / update |
|---|---|
| Load error **Try again** | `refetch` `['visitor','services']` |
| Slot month error **Try again** | `refetch` failed `['visitor','slots', id, month]` |
| Book 409 or 422 | invalidate `['visitor','slots', serviceId]` (all months) |
| Book 201 | invalidate `['visitor','slots', serviceId]` (fresh for "Book another") |
| Reconcile poll | `fetchQuery(['visitor','manage', token], { staleTime: 0 })` |
| Cancel 200 | set `['visitor','manage', token]` to the response; invalidate `['visitor','slots']` |
| Cancel 422 | invalidate `['visitor','manage', token]` (eligibility changed server-side) |

## Component tree

```
App
├─ BookingForm (views)                ← useBookingFlow(designSpec)
│  └─ DESIGNS[design].Shell
│     ├─ Coast: side panel (BrandMark, h1 "Book with …", bio, Summary, art)
│     │         + compact Summary (≤810) + StepProgress (>1 service)
│     ├─ Bloom: centred header (BrandMark + business) ; compact Summary after services
│     └─ Tempo: header (BrandMark + business | owner name) ; service bar on time step
│     └─ current view:
│        LoadingView (Skeleton ×4) | LoadErrorView (MessageState + Try again)
│        NoServicesView (MessageState + mailto)
│        ServicesView → ServiceList → ServiceCard (ServiceMark, name, desc, facts)
│        TimeView → [InfoNotice] SchedulePicker
│                   (MonthGrid|WeekStrip, SlotList, HourCycleToggle, ZonePicker)
│                   | MessageState (No times / Online booking is unavailable)
│        DetailsView → Field×4, PaymentChoice, BillLine, Button(submit), back link
│        CardView → summary lines, StripeCheckout, InfoNotice
│        ConfirmationScreen (success | processing | failed) → Summary, actions
└─ ManageBooking (views)              ← useManagedBooking / useCancelBooking
```

## Responsive behaviour (container widths, from `visitor.css`)

| Container | Behaviour |
|---|---|
| > 935 | Coast two columns 36% / 1fr, min-height 550; `--pad` 38 (Bloom 44, Tempo 32); schedule grid 1.4fr / 1fr (Bloom 1.18fr/1fr, 3 slot columns); app max-width Coast 950, Bloom 805 (620 on details/card), Tempo 650; finished 500 (Tempo 490) |
| ≤ 935 | `--pad` 29; Coast columns 33%; side padding 30/24/160; h1 42; schedule 1.25fr/1fr; Bloom 2 slot columns |
| ≤ 810 | Coast single column, max-width 625: side becomes banner (artwork right, mask fades left, bio and side summary hidden, h1 36), `.compact` summary shown above the view |
| ≤ 630 | `--pad` 22; frame radius 18; schedule stacks (days above hours); 3 slot columns; Bloom tiles → single list, h2 36; fields single column; inputs 16 px (no iOS zoom); strip buttons 66 high; Tempo hides owner name |
| ≤ 480 | `--pad` 17; h1 32, h2 23; compact service cards (marks 36); slot buttons ≥ 44 high; payment methods stacked full width ≥ 46 high |
| ≤ 340 | `--pad` 13; step numbers hidden; service arrows and service-bar mark hidden; 2 slot columns |
| ≥ 811 and viewport `max-height: 820px` | services menu compacted (V8 "shallow laptop" block) |
| hover:hover | card hover border/shadow, arrow nudge 3 px, mark rotate 24° scale 1.08; date/time hover fill |

Touch targets: date cells ≥ 40, slot buttons ≥ 44 at ≤ 480, primary button 46 high everywhere.

## Motion

- Step change: `.flowing .view` `arrive` (opacity .35 → 1, translateY 5 px → 0, 260 ms,
  `cubic-bezier(.22,.68,.35,1)`), only under `prefers-reduced-motion: no-preference`.
- Success tick `stamp` (scale .65 → 1, 470 ms, `cubic-bezier(.25,1.5,.4,1)`); skeleton `breathe`
  (1 s alternate); spinner `rotate` (600 ms linear).
- Button press scale .986; hover transitions 160 ms; mark rotation 450 ms.
- Reduced motion (`prefers-reduced-motion: reduce`): no keyframe animations, `transition: none`,
  no transforms; spinner shows a static ring with "Processing…" text; skeletons static; scroll
  into view uses `behavior: 'auto'`. The visitor form follows the OS only (the admin Reduce
  motion preference is per admin user and does not apply to visitors).

## Accessibility

- Each step view has an `h2` with `tabindex=-1`; on step change focus moves to it
  (`preventScroll` unless the form top is above the viewport, then `scrollIntoView({block:
  'start'})`; on phones the active step is scrolled into view). Failed submit focuses the first
  invalid field (order name, email, phone).
- `StepProgress`: `nav aria-label="Booking progress"`, current `aria-current="step"`, finished
  steps are buttons (not during card/confirming).
- Service cards are buttons with the visible name/description/facts as their accessible content.
- Date cells: `aria-pressed` for selected, `aria-label` "{full date}, {n} available" /
  "{full date}, unavailable", disabled when empty. Arrows: labelled "Earlier dates" /
  "Later dates". Slot buttons: `aria-label` "{full date}, {time}". Selected date heading is
  `aria-live="polite"`.
- Zone picker: native `<select aria-label="Display time zone">` overlaid on the styled label
  (keyboard + screen reader native); 12h/24h buttons `aria-pressed`.
- Fields: `<label>` wraps input; `required`, `autocomplete` (`name`, `email`, `tel`),
  `maxlength` (150/254/30/1200); invalid → `aria-invalid="true"` + `aria-describedby` error.
  Errors also announced through the form's `role="alert"` region. Bill line `aria-live="polite"`.
- Payment choice: `fieldset` + `legend` "Payment" + native radios (arrow keys).
- Notices `role="status"` (conflict/info) or `role="alert"` (payment and submit errors).
- Loading `role="status"` "Loading services…". Busy buttons `aria-busy="true"` + disabled.
- Visible focus ring: 3 px outline `color-mix(accent 70%, white)`, offset 3 px, on all controls.
- Decorative SVGs `aria-hidden`; artwork is a CSS background.

## i18n

All copy through `__`/`sprintf`/`_n` with domain `solo-booking` and translator comments; dates,
times, months, weekdays (`Intl` with `getLocale()`), money (`formatMoney`, configured currency),
durations ("30 min", "1h", "1h 30 min" via a `formatDuration` helper using `_n`-free compact
units sprintf'd for translators), counts (`_n( '%d available', … )`). Weekday headers from `Intl`
(`weekday: 'short'`), not V8's hard-coded "Mo…Su". New strings (V8 copy): "Choose a service",
"Book a session", "With %s", "Book with %s", "Book an appointment", "Book a time", "Change",
"Choose a date & time", "Service", "Date & time", "Your details", "Booking progress", "Earlier
dates", "Later dates", "View all", "Morning", "Afternoon", "Evening", "Display time zone",
"Business time", "Your time", "%s time", "%1$s · %2$s in %3$s", "(+1 day)", "No times available",
"Online booking is unavailable", "Contact %s to arrange a time.", "Other services", "Full name",
"Message", "(optional)", "Pay in person", "Pay by card", "Payment", "%s at your appointment",
"%1$s now · %2$s at your appointment", "%s now", "No payment needed", "Continue to payment",
"Confirm booking", "Confirming…", "Preparing checkout…", "Enter your name.", "Enter your email.",
"Enter your phone number.", "Enter a valid email.", "That time was just booked. Choose another
time. Your details are saved here.", "Service total", "Due at your appointment", "Due now", "Pay
%s", "Retry %s", "You're booked!", "Add to calendar", "Book another", "Manage booking", "%1$s
paid · %2$s left", "%s paid", "Payment received", "Your payment is being processed. You'll get a
confirmation email shortly.", "We couldn't confirm your booking", "Your appointment", "You can
cancel this appointment here.", "Contact %s for help with your booking.", "Cancel booking",
"Cancel this booking?", "You'll give up this time. This action can't be undone.", "Keep booking",
"Yes, cancel booking", "Booking cancelled", "Book another session", "Back to confirmation",
"Couldn't load services", "Check your connection and try again.", "Try again", "No services
available", "Contact %s to arrange a booking.", "Loading services…", "%1$s with %2$s" (ics).
Existing strings that remain (manage not-found/error copy, card hold copy) are reused verbatim.
RTL: logical properties throughout (`margin-inline`, `inset-inline-end`, `padding-inline`,
`text-align: start`); directional icons (back/next/arrow/chevron) mirror via
`:dir(rtl) .icon.directional { transform: scaleX(-1) }`; Coast artwork mask direction follows
`:dir(rtl)`.

## Risks / Trade-offs

- [Token returned in book response widens disclosure] → only to the creating request; same rights
  as the emailed link; spec updated explicitly.
- [Webhook slower than 12 s] → `processing` state is honest and the email still confirms.
- [Week strip near a month edge needs the next month] → prefetch the following month.
- [Stripe iframe cannot use SoloInter] → system font inside the card field; acceptable.
- [Bundle: React Query +12 KB, minus react-day-picker/date-fns/Tailwind/react-icons] → net
  smaller; measured in verification.
- [Theme rules on the host element itself (margin, width)] → by design the theme controls the
  surrounding space (handoff); the isolation test asserts the inside only.

## Migration Plan

No data migration. Deploy = new bundle + PHP config keys. Rollback = revert the change; the added
response fields are additive and unused by older clients.

## Implementation notes (reconciled with what landed)

- C9 already localized `soloBooking.design`; C10 adds `data-design` on the mount and the
  `BookingForm::design( ?string $override )` seam (preview → override → `form_design` → `coast`),
  compatible with C11, which owns the block/shortcode `design` attribute. The client reads
  `data-design` → `soloBooking.design` → `coast`.
- CSS is not co-located per component: shared rules live in `styles/components.css` and each design
  in `designs/<id>/<id>.css` (a near 1:1 port of `visitor.css`, easier to diff against V8).
- The reducer has an `INVALID { errors }` event (field errors on submit/blur) beyond the D2 table.
- Service mark tone comes from `tile_color` (index mod 4), falling back to the service id.
- `:host` carries `!important` guards (display, padding, border, background, opacity, filter,
  transform, overflow, height…): shadow-tree important declarations beat a theme's important ones.
- Date buttons expose their full label ("Tuesday, December 22, 3 available") through a visually
  hidden span with the visible digits `aria-hidden`, instead of `aria-label` (axe
  `label-content-name-mismatch`).
- Isolation proof (`customer-theme-isolation.spec.ts`): every element's box and 35 computed
  properties are compared exactly, and card pixels with ≤0.1% antialiasing noise. Out of scope by
  design: transforms/filters/clipping on the host's *ancestors* (they move the whole page area) and
  a theme declaring `@font-face` with our private family names (`SoloInter`, `SoloCardo`).
- e2e `customer-designs.spec.ts` was folded into `customer-a11y` (every step of every design,
  booking end to end), `customer-mobile` (three designs at 390) and `customer-states` (Bloom/Tempo
  journeys). `customer-card.spec.ts` was not added (no Stripe test keys in this environment).

- Review fixes: a `HH:MM:SS-00:00:00` slot (ends at midnight) validates (`Core\Validation`, WallClock 1440);
  reconciliation treats `rejected` as failed and the failed-after-card copy asks the customer to contact the
  business; manage screens refocus their heading; a 422 `slot_unavailable` is a conflict; card is not offered
  below `MIN_CARD_CHARGE` (50, mirrors `PaymentSettings`); `.container` is an atomic inline box so ancestor
  `text-decoration` does not propagate, and `:host` also pins zoom, writing-mode, contain, content-visibility,
  outline, clip-path, mask, mix-blend-mode, height (fit-content, for vertical writing-mode parents) and a zero
  strut; formatters take the locale (read once in `config.ts`) through `LocaleContext`.

## Known deviations from V8

- Month grid starts on WordPress `start_of_week` (V8 is fixed Monday); weekday names come from
  `Intl` (e.g. "Mon" instead of "Mo").
- Zone list suffix "Business time" instead of "Studio" (the plugin does not assume a studio).
- `direction: ltr` is not forced; RTL pages render mirrored with logical properties.
- Card step has no "Your details" back link (D7); declined copy uses Stripe's localized message
  with a Retry button instead of V8's fixed sentence.
- With exactly one offered payment method no radio group is shown; the bill line names the
  method (existing requirement "Only accepted payment methods are offered").
- Payment card UI is Stripe's Payment Element (V8 shows a demo card row).
- Extra states not in V8: `processing` (webhook pending) and `failed` (booking expired/cancelled
  before confirmation).
- Manage view keeps the existing "not found" / "couldn't load" states and the cancellation
  cut-off sentence when cancelling is closed.
- No "Preview only" footers, sample details, review toolbar, scene/width switchers or `.ics`
  "Preview" labelling.
- Stripe card fields use the system font (iframe cannot load document-scope fonts).
- Tempo disabled week days use a muted grey (V8 dims them with opacity).
- Fixed-offset zones (`Etc/GMT+5`) are labelled `UTC-05:00` rather than a city.
