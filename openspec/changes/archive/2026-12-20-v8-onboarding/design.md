## Context

- `SetupService::status()` is served inside `GET /dashboard` (`setup`). It has no bookings signal,
  no page title/edit link, no profile; `edit_url` only comes back from `POST /setup/booking_page`.
- `SetupChecklist.tsx` (159 lines, inline styles) + `setup.ts` render a 4-row card; publish is an
  unconfirmed one-click mutation. Services and Settings know nothing about setup.
- `BookingPage::current()` records an unrecorded published page that holds the block/shortcode
  (a write on read, existing behaviour); `ensure()` creates "Book an appointment" when none exists.
- V8 behaviour comes from `admin.js` (`firstRun()`, `openingSteps()`, `pageCard()`, `manager()`,
  `publish()`, `embedGuide()`, `returnToSetup()`, `copy()`), geometry from `admin.css`.
- C3 (parallel) rewrites the dashboard page/payload; C4 is implemented after it lands.

## Goals / Non-Goals

**Goals:** exact V8 first-run experience on real data; one authoritative setup read usable from any
screen; no endpoint that publishes as a side effect of reading; zero chance that a quiet day or an
empty filter triggers onboarding; screen-agnostic pieces in one shared module.
**Non-Goals:** see proposal.

## Decisions

### D1. Dedicated `GET /setup`; `GET /dashboard` stops embedding `setup`

Services and Settings need setup truth (return bar, completion after save, manager from
Settings → Booking form) without loading dashboard stats, and the dashboard must not render its
body until setup resolves (handoff: "wait for the setup request to resolve"). One resource, one
cache key (`queryKeys.setup`), one invalidation target. `SetupService::status()` remains the single
builder; `DashboardService` drops its `SetupService` dependency.
*Rejected:* keeping `setup` in `GET /dashboard` and adding `GET /setup` (two caches for one fact,
staleness bugs); reading setup from `GET /options` + `GET /booking_types` on the client
(re-implements server rules — roadmap rule 4).

### D2. First-run is derived from the complete dataset, in one pure function

`deriveOwnerState(setup)` (Jest-tested, no React) returns `{ kind, steps, doneCount, total,
nextStep, firstRun, complete }`:

| `kind` | Condition | Shows |
|---|---|---|
| `setup` | `!has_bookings && !complete` | Setup hero. Covers *new owner*, *payments blocked*, *ready to publish* — they differ only by which steps are done/shown (`nextStep`). |
| `first_booking` | `!has_bookings && complete` | "Ready for your first booking" view |
| `established` | `has_bookings && complete` | Regular dashboard (**includes the quiet day**) |
| `incomplete_with_bookings` | `has_bookings && !complete` | Regular dashboard + narrow warning |

`complete = has_service && has_availability && has_booking_page && !payments_blocked`.
`firstRun = kind in (setup, first_booking)`. Inputs are only `GET /setup` flags: today's bookings
and any list filter are not inputs, so a quiet day or a filtered-empty list cannot reach onboarding.
`has_bookings` = any booking whose status is not `expired` (an abandoned checkout hold must not make
a new owner "established"; cancelled/rejected still prove history).
Steps (order fixed): `service`, `hours`, `payments` (**only when `payments_blocked`**), `publish`.
`nextStep` = first incomplete step. The `publish` step is *enabled* only when service, hours and
(not blocked) are done (V8 `ready`). `total` = 3, or 4 while blocked.
*Rejected:* a server-computed `state` string (UI copy variants would leak into the API); "today has
no bookings" as a signal (explicitly forbidden by the handoff).

### D3. Shared module `ui/src/shared/setup/`, not a feature

Setup is rendered by the Dashboard, the Services and Settings screens and its dialogs open from the
header and Settings. Roadmap rule: cross-feature pieces live in `ui/src/shared/`; features never
import each other.

```
ui/src/shared/setup/
  api.ts                    useSetup, usePublishBookingPage (TanStack Query)
  context.tsx               BookingPageDialogsProvider + useBookingPageDialogs()
  lib/ownerState.ts         deriveOwnerState, firstRunHeader          (+ .test.ts)
  lib/steps.ts              step copy/labels from setup               (+ .test.ts)
  lib/returnFlow.ts         parseStep, isStepComplete, returnHint     (+ .test.ts)
  components/SetupGate.tsx          loading | error | hero | first booking | children
  components/SetupHero.tsx          launch panel (ArtBanner, ProgressSegments, StepRow[], PaymentFooter)
  components/FirstBookingView.tsx   "Ready for your first booking"
  components/BookingPageSidePanel.tsx  page sample + embed prompt
  components/SetupWarning.tsx       narrow warning
  components/SetupReturnBar.tsx + useSetupReturn.ts
  components/BookingLinkTools.tsx   Copy booking link + chevron
  components/dialogs/BookingPageDialog.tsx   one Dialog, views: manage | preview | publish | created | embed
  components/{StepRow,ProgressSegments,LinkRow}.tsx   screen-specific atoms
  index.ts                  public surface (the only import path for features)
```
*Rejected:* `features/onboarding` (would force dashboard/settings/services to import a sibling
feature); inside `features/dashboard` (Settings/Services would import dashboard).

### D4. Seam with C3 (dashboard) — contract C3 and C4 both honour

C3's proposal names `DashboardState` as the selector C4 extends and keeps `setup` in `GET /dashboard`
plus the legacy `SetupChecklist` until now. C4 reconciles as follows: `DashboardState` takes its
owner kind from `useOwnerState()` (below); C3's `setup` payload key and legacy checklist are removed
here (D1); C3's chevron (page-manager hook) becomes `BookingLinkTools`.

The dashboard page (C3) does exactly this and nothing else about setup:

```tsx
<PageLayout title=… tile=… summary={firstRun ? header.summary : …} actions={<BookingLinkTools /> + New booking}>
  <SetupGate>            {/* renders hero/first-booking/loading/error itself, else its children */}
    <SetupWarning />     {/* null unless incomplete_with_bookings; placed above the schedule */}
    …regular dashboard body (C3)…
  </SetupGate>
</PageLayout>
```
`useOwnerState()` (exported) returns `{ status: 'pending'|'error'|'ready', kind, firstRun, header:
{title, summary} | null, setup }`. While `firstRun`, C3 hides the booking-link tools, **New booking**
and the Statistics preference row (V8 `.without-records` rules) and uses `header` for title/summary
("Welcome, {first name}" / "Set up Solo Booking" or "Your booking page is ready"). `BookingLinkTools`
returns `null` unless `booking_page` exists. If C3 has already named these differently, C3 wins on
placement and this change renames its exports — the behaviour above is what is binding.

### D5. Edit link is read-only and permission-checked

`BookingPage::summary(?WP_Post): ?array` → `{ id, title, url, edit_url }` where `edit_url` is
`get_edit_post_link($id, 'raw')` **only if** `current_user_can('edit_post', $id)`, else `null`.
`GET /setup` never calls `ensure()`. The UI hides **Edit page** when `edit_url` is null.
*Rejected:* calling `POST setup/booking_page` on load to obtain the link (publishes pages as a read).
Known, accepted: `current()` may record an unrecorded existing page (idempotent option write) and
runs one `get_posts(s=solo-booking, 5)` when none is recorded.

### D6. Publishing: confirm → mutation → result view; failure keeps setup intact

`POST /setup/booking_page` → `{ created, id, title, url, edit_url }`. `ensure()` runs inside
`DB::withLock('booking_page', 5, …)` so concurrent tabs converge on one page (existing "one page"
scenario stays true under concurrency). UI: confirmation dialog (explains the WordPress change) →
button disabled + `aria-busy` + "Creating…" → on success the dialog switches to the **Booking page
created** view (or **Booking page found** when `created === false`, saying the existing page is
used and nothing new was created) and `setup` is refreshed; on failure an inline `role="alert"`
notice ("We couldn't create the page. Your setup is saved. Try again."), button re-enabled as "Try
again" and focused, **no** setup/query mutation. The dialog cannot be dismissed while pending
(Esc/overlay/close ignored) so the outcome is never lost. The mutation opts out of the global
error toast (`meta: { inlineError: true }`, honoured in `queryClient`'s `MutationCache.onError`).
*Rejected:* optimistic "published" state (V8 never fakes success; server stays authoritative);
toast-only failure (V8 `save-failed.png` pattern is inline, close to the action).

### D7. One dialog, view-switched, provider-owned

`BookingPageDialogsProvider` (mounted once beside `QueryClientProvider`) holds
`{ view: null | 'manage' | 'preview' | 'publish' | 'created' | 'embed', returnTo }` and exposes
`open(view, opts?)`. Hosts (hero buttons, side panel, header chevron, Settings row, warning bar)
call `open()`; they never render dialogs. Views swap content inside one Radix `Dialog` (V8 swaps
modal content; focus stays trapped, title changes, a polite live region announces the new title).
`onCloseAutoFocus`: Radix returns focus to the trigger; if the trigger was unmounted (e.g. publish
removed the hero button) focus goes to the page `h1`.
*Rejected:* a dialog per host (duplicated state, focus-return bugs); route-based dialogs (`?open=`
is a concept review device).

### D8. "Preview page" has two honest meanings

Published: link to `booking_page.url`, new tab (`rel="noopener"`). Not published: an in-app preview
view built from `services.preview` + profile (no public page exists), with a link to Settings →
Booking form to choose the form design (replaces the concept's "Try the visitor form", which would
need a page). Embed view and block-editor mock: see D9.

### D9. Embed instructions are static; the editor mock is not shipped

The dialog imports the shared pure module `ui/src/lib/embed.ts` authored by C11 (`BLOCK_NAME`,
`blockTitle()`, `shortcode()`, `embedGuidance()`, `ONE_METHOD_NOTE`) — no strings or block names are
duplicated here. Layout: block steps (V8: choose **+**, search **Booking form**, insert the Solo
Booking block), shortcode in a `CopyField`, the one-method note. The "See the block in the
editor" row and `block-editor.png` mock are dropped (native editor). If C11 is not yet
implemented when this lands, C4 creates `lib/embed.ts` with exactly C11's exports and C11 adopts it.

### D10. Guided return = URL `step` param + a hook the host screens call after save

`/booking_types?step=service`, `/settings?tab=availability&step=hours`,
`/settings?tab=payments&step=payments` (V8's `payment` is normalised to `payments`; `parseStep`
ignores unknown values). `<SetupReturnBar step>` shows "← Back to setup" + a hint above the page
header. `useSetupReturn(step)` returns `{ onSaved }`; hosts call `onSaved()` after a **successful**
save: it invalidates `setup`, awaits the refetch, and if `isStepComplete(step, setup)` navigates to
`/dashboard` and announces "Setup updated" (toast, polite); otherwise the bar hint switches to the
"not complete yet" text (hidden service / empty schedule leaves the step open). Arriving on an
already complete step does **not** redirect (V8 fires only after a save). Services with
`step=service` and no services at all opens the existing New service editor (V8 `open=new-service`).
Existing screens get minimal hooks now; C5/C9 must keep the contract (listed below).

### D11. Setup refresh strategy

`useSetup()` = `useQuery(queryKeys.setup)` with `staleTime 15s`, `refetchOnWindowFocus: true` (the
owner edits/trashes the page in another tab, then comes back). See the invalidation map.

### D12. Reuse inventory; one new molecule

Uses `Panel` (default/warm), `Button`, `IconButton`, `Badge` (page status), `Avatar`, `Notice`
(return bar = info, warning bar = warning, publish error = danger), `CopyField`, `Dialog`
(`size="md"`), `EmptyState`/`ErrorState`/`LoadingState`, `Skeleton`, `Icon`, `Tooltip`, `useToast`.
**New `components/molecules/ArtBanner`** (`size: 'lg' | 'sm'`, children): warm-sand gradient +
coastal artwork (`design-system/assets/coast.webp`, decorative, `aria-hidden`, logical
gradient direction). Justification: the same header appears in the hero, the first-booking hero and
three dialog views; C5/C9 headers can reuse it. Needs `Icon` additions: `sparkle`, `code`, `eye`,
`edit`, `copy`, `link`, `list` (C1 icon set already lists most; add any missing).

## API contract changes

### `GET /wp-json/solo-booking/v1/setup` — new (AuthMiddleware: `manage_options`, REST nonce)

No parameters. Never writes plugin data except the existing idempotent `booking_page_id` record
done by `BookingPage::current()`; never creates or publishes a page.

```
200 { success: true, data: {
  has_service:        bool,   // BookingType::offered()->exists()
  has_availability:   bool,   // hours.weekdays > 0
  has_booking_page:   bool,   // booking_page !== null
  has_bookings:       bool,   // Booking::notExpired()->exists()
  payments_ready:     bool,   // PaymentSettings::acceptsCard()
  payments_blocked:   bool,
  accepts_cash:       bool,   // PaymentSettings::acceptsCash()
  booking_page: null | { id: int, title: string, url: string, edit_url: string|null },
  profile:  { business_name: string, owner_name: string },
  hours:    { weekdays: int /*0-7 days with ranges*/, timezone: string /* IANA */ },
  services: { total_count: int, active_count: int,
              preview: [ { id: int, name: string, duration: int /*min*/, price: int /*minor units*/ } ] }
                                      // active only, oldest first, max 3
} }
401/403  unauthenticated / not manage_options (same as other admin routes)
```
Removed from the shape: `booking_page_url` (use `booking_page.url`). `GET /dashboard` no longer
contains `setup`.

### `POST /wp-json/solo-booking/v1/setup/booking_page` — changed response

```
200 { success: true, data: { created: bool, id: int, title: string, url: string, edit_url: string|null } }
500 { success: false, message }   // wp_insert_post failed; nothing recorded
503 { success: false, message }   // lock not acquired in 5s ("The server is busy. Please try again.")
```
Idempotent: a second call returns the same `id` with `created: false`. No request params.

No sort/pagination (no list endpoints).

## Data flow and query invalidation

`queryKeys.setup = ['setup']`.

| Mutation (hook) | Invalidates `setup` | Notes |
|---|---|---|
| `usePublishBookingPage` | yes (+ writes response into cache via `setQueryData` partial merge is **not** used; refetch is authoritative) | also `dashboard` is not affected |
| booking-types create/update/delete/hide/duplicate (`useInvalidateTypes`) | yes | service flags, `payments_blocked`, preview |
| `useSaveSettings` (`POST options`) | yes | hours, cash/card flags, profile, currency |
| schedule exceptions create/delete | no | `has_availability` ignores exceptions |
| admin `useCreateBooking` / cancel | yes (create only) | `has_bookings` |
| window focus on any screen using `useSetup` | refetch | page edited/trashed elsewhere |

Guided return: `onSaved()` → `invalidateQueries(setup)` (awaited via `refetchQueries`) → decision
from fresh data (never from the optimistic form state).

## Component tree

```
Dashboard page (C3)
├─ PageLayout actions: <BookingLinkTools/> (Button "Copy booking link" + IconButton chevron "Booking page options")
└─ <SetupGate>
   ├─ pending → <LoadingState label="Loading dashboard…"> (hero skeleton: Skeleton art/heading/line)
   ├─ error → <ErrorState onRetry> "We couldn't load your dashboard"
   ├─ kind=setup → .welcome grid
   │    ├─ <SetupHero> Panel(padded=false) → ArtBanner(lg){label, h2, progress text, ProgressSegments}
   │    │      → <ol> StepRow × (3|4) → PaymentFooter (when !blocked)
   │    └─ stack: <BookingPageSidePanel> (Panel: header+Badge, Avatar profile, services, button)
   │              + embed prompt Panel (PageMark-style tile, "See how")
   ├─ kind=first_booking → .welcome grid: Panel{ArtBanner "Setup complete", share link CopyField,
   │       option row "Booking for a client? Add a booking"} + <BookingPageSidePanel>
   └─ else → <SetupWarning/> (Notice warning + "Continue") + children
Services / Settings: <SetupReturnBar step/> above PageHeader (when ?step=)
Settings → Booking form: LinkRow "Booking page" → open('manage')
Root: <BookingPageDialogsProvider> → <BookingPageDialog> (Dialog md)
```

## Behaviour details (from `admin.js`)

- Hero copy: label "Getting started", h2 "Let's open your calendar", "N of M steps complete".
  Done steps show a check in the number disc and a plain button "Edit →" (publish: "Manage →");
  the next step is highlighted (green disc, primary button with arrow); later steps are
  secondary buttons. Publish is disabled until ready. Footer row (not blocked): card ready → "Card
  payments enabled" + "Manage payments"; cash only → "Cash payments enabled" + "Set up Stripe";
  neither → "Only free bookings are available" + "Set up Stripe". Both go to
  `/settings?tab=payments&step=payments`.
- Step actions: service → `/booking_types?step=service` (button "Add service", or "View services"
  when `services.total_count > 0`); hours → `/settings?tab=availability&step=hours` ("Set hours");
  payments → `/settings?tab=payments&step=payments` ("Set up payments"); publish → `open('publish')`
  ("Review page"), done → `open('manage')`.
- Warning reasons/priority: "Add an active service" → "Set your booking hours" → "Choose a payment
  method" → "Publish your booking page", each + " so clients can book online."
- First booking "Add a booking" → `/bookings?new=1` (Bookings opens its New booking flow and removes
  the param).

## Responsive (V8 `admin.css`)

| Breakpoint | Behaviour |
|---|---|
| default | `.welcome` grid `minmax(0,1fr) clamp(334px,31%,410px)`; hero art min-height 186, padding 30/34; step row min-height 110; step list padding 4/32; option row padding 21/32 |
| ≤1180px | side column `308px`; step list padding 2/20, step gap 10; option/first-link/art inline padding 21; art gradient lighter |
| ≤1000px (`max-tablet`) | single column; side stack becomes two columns (page sample + embed prompt side by side) |
| ≤782px (WP) | controls ≥ 40px tall (existing `admin-responsive` rule overrides V8's 35–38px) |
| ≤760px | side stack single column; step row grid `32px 1fr`, button on its own row (column 2, start-aligned); option row/return bar/warning wrap with 10px gap; hero h2 max-width 70%; art `background-size: auto 100%`; manager dialog actions font 12.5px / padding 0 10px |
| height ≤840px (`short`) | hero art padding-block 23 / min-height 158; step min-height 91; option padding-block 17 |
| Dialogs | `Dialog size="md"`, `max-height 91dvh` scrolls inside; full-bleed margins ≤ 760 per C1 |

Breakpoints 1180 and 760 are page-local arbitrary variants (`max-[1181px]:`, `max-[761px]:`) per C1
D5; 1000 and 782 use `max-tablet:` / `max-wp:`; height uses `short:`.

## Motion

- Progress segments: the segment that becomes filled plays `sb-fill-x` (scaleX 0→1, origin
  inline-start, 460ms ease-out) — V8 `coastStep`.
- Hero skeleton: `sb-shimmer` (V8 `coastBreathe`). Dialog enter/exit and button transitions come
  from C1 (`Dialog`, `Button`).
- **Reduced motion** (OS setting or `data-sb-motion="reduce"`): C1's kill switch removes both; the
  segments simply appear filled, the skeleton is static; nothing depends on animation to convey
  progress (text "N of M steps complete" always present).

## Accessibility

- Hero `<section aria-labelledby>`; steps in `<ol>`; next step `aria-current="step"`; done steps
  expose "Completed" (visually hidden) instead of relying on the check icon; progress segments
  `aria-hidden` (text carries it).
- Disabled Publish uses `aria-disabled="true"` + `aria-describedby` ("Finish the earlier steps
  first.") so it stays focusable and explained; activating it does nothing.
- Return bar and warning are `Notice` (`role="status"` / polite); publish error `role="alert"`;
  copy fallback hint `role="status"`.
- Dialog: Radix focus trap, Esc closes (except while publishing), focus returns to the opener or
  `h1`, title changes announced via a polite live region, close button labelled "Close".
- All icon buttons labelled; chevron has a Tooltip ("Booking page options"); decorative art
  `aria-hidden`; links opening a new tab say so in their accessible name suffix ("opens in a new tab").
- Keyboard: every action reachable by Tab; `CopyField` input is a read-only, focusable,
  selectable text field with a label.

## i18n

All strings `__()`/`_n()`/`sprintf` with text domain `solo-booking`: progress via
`_n('%1$d of %2$d step complete', '%1$d of %2$d steps complete', total)`; hours via
`_n('%d day a week', '%d days a week', n)`; "%1$d active · %2$s" / "%1$d active · %2$s and more";
welcome via `sprintf(__('Welcome, %s'), firstName)`. Prices via existing `formatMoney` (Intl,
business currency), durations via `formatDuration`. Layout uses logical properties; arrows/chevrons
mirror in RTL (C1 mirrored icon set). Long German/Finnish labels must wrap (`overflow-wrap:anywhere`
on step titles, as V8) — checked in C12 sweep.

## Cross-change contracts (must survive C5/C6/C9/C11)

0. Cross-change impact to reconcile at implementation: C3 (`setup` in `GET /dashboard`, legacy
   checklist) and C5 (invalidates `dashboard` "for setup `has_service`") must instead use
   `GET /setup` / `queryKeys.setup`. C4 owns that edit when it lands (it runs after C3 and C5-compatible).
1. Services screen: renders `<SetupReturnBar step="service">` when `?step=service`, opens the New
   service editor when the catalog is empty, calls `useSetupReturn('service').onSaved()` after a
   successful create/update/hide, and every service mutation invalidates `queryKeys.setup`.
2. Settings: same for `hours` (availability save) and `payments` (payments save); `?tab=` routing
   (`booking-form` tab key) stays; Booking form section keeps a "Booking page" entry calling
   `open('manage')`.
3. Bookings: `?new=1` opens New booking then clears the param; empty state offers "Booking page"
   (`open('manage')`) — C6 builds `empty-bookings.png` with it.
4. `GET /setup` shape is the stable contract; C9's Stripe dialog must keep `payments_ready` /
   `payments_blocked` semantics and invalidate `setup`.

## Risks / Trade-offs

- [C3 lands different names/placement] → D4 states the behavioural contract; renaming is mechanical.
- [`has_availability` ignores time off] → unchanged server rule; documented, not widened here.
- [Existing e2e specs assert "Get started" region / "Choose how customers pay"] → updated in Tests.
- [Advisory lock needs MySQL `GET_LOCK`] → already required by the booking slot guard.
- [Page trashed in WordPress after publishing] → `booking_page` becomes null on next focus refetch;
  owner state falls back to `setup`/`incomplete_with_bookings` with the Publish step open — correct.

## Migration Plan

No schema/option changes. API removal (`dashboard.setup`, `setup.booking_page_url`) is internal to
the bundled admin app and ships together with the new UI. Rollback = revert the change.

## Known deviations from V8

- Dialog width: C1 `size="md"` 530px vs V8 490px.
- Published **Preview page** opens the live page in a new tab; unpublished opens the in-app
  preview whose "Try the visitor form" link is replaced by "Choose a form design" (no public page).
- **Edit page** opens the native WordPress editor (new tab) and is hidden without a permitted
  `edit_url`; the block-editor mock and "See the block in the editor" row are not shipped.
- Concept disclaimers ("Sample address", "Simulation only", "No public page was created") and the
  `?open=`/`?demo=` URL devices do not exist; return uses a "Setup updated" toast instead of
  `?state=progress`.
- Step param value is `payments` (V8: `payment`); header greeting uses the WP display name.
- Publish dialog cannot be dismissed while the request is in flight.
- Touch targets ≥ 40px at ≤782px (V8: 35–38px), per existing `admin-responsive` rule.
- WP footer/admin notices remain (C1 shell).
- Segment fill uses a new `sb-fill-x` keyframe (V8's `sb-grow-bar` scales Y).
- First-run header date tile uses the browser date (no business clock before dashboard data exists); first-run header menu is "Page layout" (`preferenceRows="page"`).
- Tablet/phone: `PageHeader` only forces the tools row full-width when `actions` exist, so the layout menu sits beside the title as in V8.
- Reconciled with `docs/redesign/CONTRACTS.md`: `GET /setup` is the only setup source, `/dashboard` has no `setup`, query key `setup`; `embed.ts` created here for C11 to reuse.
- Visual diff vs V8 (share of differing pixels, data/date text differs by design): start 3.2% @1920, 5.4% @1366, 6.6% @1024, 22% @820, 16% @390; quiet 5–11% desktop. Remaining mobile/tablet diff is mostly V8 sample name/date and WP chrome offsets. Composites: `tests/visual/.output/compare/onboarding-*.png`.
