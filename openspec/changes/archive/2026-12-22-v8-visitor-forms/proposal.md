## Why

The customer booking form is the only screen visitors see, and today it is one narrow Tailwind
card (`max-w-lg`, service `<select>`, react-day-picker) that the active theme can break: the
audit injected ordinary theme CSS (`html{font-size:10px}`, inherited `letter-spacing`,
`text-transform`, `text-align`, `line-height`) and the form rendered uppercase, tracked, centred
and rem-shrunk (docs/redesign/V8-AUDIT.md §9, `current-customer-form-hostile-theme.png`). Coast V8
replaces it with three visitor designs (Coast, Bloom, Tempo) on one shared step flow, with its own
scoped stylesheet inside the shadow root, container-query responsiveness and every failure state
designed (FRONTEND-HANDOFF.md). Roadmap change C10; decision log D8 (RTL), D9 (visitor CSS),
D10 (artwork), D1 (pending = card checkout in flight).

## What Changes

- **One booking flow, three layout shells.** The current single-page `BookingForm` becomes a pure
  step reducer (`flow/machine.ts`) + one hook (`useBookingFlow`) driving service → date & time →
  your details → card payment → confirmation, plus the manage/cancel view. Designs in
  `ui/src/frontend/designs/{coast,bloom,tempo}` are presentational shells (frame, header/side
  panel, service-menu style, schedule variant) and never fork validation, availability,
  submission or checkout.
  - **Coast** (default): two-column card, intro panel ("Book with {first name}", bio, brand mark,
    coastal artwork, live summary) + 3-step progress; at ≤810 px container width a compact banner
    and summary above the steps.
  - **Bloom**: centred warm menu ("Book a session", "With {owner name}"), pastel tiles with
    botanical marks in a two-column grid; a single list at ≤630 px.
  - **Tempo**: opens on the first active service with a week strip; **Change** opens the full menu;
    service name, duration and price stay visible in a service bar.
- **Shared schedule model**: one set of slot records (business-local date + `start_time` range +
  UTC instants) feeds the month grid (Coast/Bloom), week strip (Tempo) and next-day suggestions;
  times are grouped by their date in the display zone (`lib/timezone.ts`); a time-zone picker lists
  the business zone, the browser zone and a short list; a 12h/24h toggle; both times are shown when
  the display zone differs from the business zone.
- **All states**: loading skeleton, load error with **Try again**, no services, single service
  (auto-selected, no step back to the menu), free service (no payment step), no times, payment
  methods unavailable, slot taken on submit (contact draft kept, availability refreshed, notice),
  card declined (retry in place), success (configured message or allowed redirect, **Add to
  calendar** `.ics` from UTC instants, **Book another**, **Manage booking**), payment still
  processing, manage / cancel (existing token, server eligibility).
- **Booking status reconciliation**: success is shown only after the server says the booking is
  `approved` (cash/free: the book response; card: polling `GET manage/{token}` after Stripe
  confirms).
- **Theme isolation (D9)**: closed shadow root kept; stylesheet linked inside the shadow root before
  the form is revealed; `.sb-form { all: initial; container: sb-form / inline-size }` boundary,
  px units only, tokens declared on the in-shadow container, `@container` breakpoints 935 / 810 /
  630 / 480 / 340 (+ min 811 with `max-height: 820px`), logical properties, no forced
  `direction` (D8). Tailwind, `react-day-picker` and the C1 interim `frontend.css` are removed from
  the visitor bundle. Fonts `SoloInter` / `SoloCardo` come from C1's document-scope
  `solo-booking-fonts` stylesheet.
- **API additions (additive, no migration)**:
  - `POST bookings/book` response adds `status`, `manage_token`, `start_utc`, `end_utc`.
  - `GET manage/{token}` response adds `amount`, `paid_amount`, `payment_method`.
  - Frontend config (`soloBooking`) adds `design`, `owner_name`, `bio`, `max_advance`.
  - Mount point printed as `<div id="solo-booking" data-design="…">`.
- **Server-resolved design**: `BookingForm` resolves the effective design once per render (site
  `form_design` from C9, else `coast`) and hands it over as `soloBooking.design` + `data-design`
  — the seam C11 extends with the per-embed `design` attribute.

## Non-goals

- Owner-side design selector (C9), block/shortcode `design` attribute and block editor preview
  (C11).
- Customer self-reschedule, waitlists, accounts (deferred).
- Any concept-only behaviour: review toolbar, scene switcher, width switcher, "Test theme styles"
  toggle, `showcase.css`, sample clock, fixture business/services/visits, demo card, simulated
  delay, "Preview only" footers, fake success, `.ics` labelled "Preview".
- New payment methods or changes to server availability, buffers, notice, cancellation rules or
  Stripe lifecycle.

## V8 reference implemented

`design-concepts/coast-v8/`: `FRONTEND-HANDOFF.md`, `frontend.html` / `booking.html` (flow and
states only), `visitor.js` (behaviour, copy), `visitor.css` (geometry, palettes, breakpoints,
motion), `visitor-fonts.css` (font registration, via C1), `verify-visitor.cjs` (journeys),
`assets/coast.png` (via C1 re-encode). PNG checkpoints: `visitor-coast.png`,
`visitor-coast-mobile.png`, `visitor-bloom.png`, `visitor-bloom-mobile.png`, `visitor-tempo.png`,
`visitor-tempo-mobile.png`, `visitor-time.png`, `visitor-details.png`, `visitor-card.png`,
`visitor-conflict.png`, `visitor-success.png`, `visitor-manage.png`, `visitor-comparison.png`.
`showcase.css` is review-only; only its hostile "stress" rules are reused, in a test.

## Depends on

- **C1 `v8-design-system`**: `design-system/tokens.css`, `solo-booking-fonts` (SoloInter,
  SoloCardo) enqueued by the shortcode/block, `design-system/assets/coast.{webp,png}`,
  `tests/visual` harness + V8 seed, visitor-form regression baseline (re-baselined here).
- **C9 `v8-settings`**: the validated `form_design` option (`coast|bloom|tempo`, Coast
  fallback). If C9 lands a shared validator (`Support\FormDesign`), C10 reuses it; otherwise C10
  adds it (see design D3).
- **C2 `eloquent-query-layer`**: none of its APIs are needed (no new list queries).

## Impact

- **PHP**: `Shortcodes/BookingForm` (design resolution, `data-design`, new config keys);
  `Http/Controllers/BookingController::book` (response fields); `Services/BookingService::
  createFromPublic` (returns status + UTC bounds); `Services/CustomerBookingService::present`
  (payment fields); possibly new `Support/FormDesign` (if C9 has not added it). No new routes,
  options, tables, cron hooks or transients → no migration and no `uninstall.php` change.
- **UI**: `ui/src/frontend/**` restructured (flow/, api/, components/, views/, designs/, styles/);
  `components/BookingForm.tsx`, `SchedulePicker.tsx`, `ConfirmationScreen.tsx`,
  `ManageBooking.tsx`, `StripeCheckout.tsx` rewritten on the new structure (names kept);
  `fields.tsx`, `PaymentMethods.tsx`, `hooks/useFetchBookingTypes.ts`,
  `hooks/useMonthlySlots.ts`, `frontend.css` removed; `types/global.d.ts` config type;
  `@tanstack/react-query` added to the visitor bundle; `react-day-picker`/`date-fns` and
  Tailwind no longer imported by it.
- **Specs**: `customer-booking-form` (modified/added/removed), `public-booking-api` (added),
  `customer-self-service` (modified).
- **Tests**: PHP integration (book response, manage payload, shortcode config/design); Jest for
  every pure flow module; Playwright: rewritten `support/booking-form.ts`, updated
  `customer-books-cash`, `customer-mobile`, `customer-manage-cancel`,
  `admin-booking-form-block`; new `customer-designs`, `customer-states`,
  `customer-theme-isolation`, `customer-card` (opt-in with Stripe test keys); visual pairs for the
  three designs and states; visitor regression baseline updated deliberately.
- **Migrations / uninstall**: none (no stored data added; `form_design` is C9's and C9 owns its
  uninstall entry).
