## Why

V8 turns the first run of Solo Booking into a guided opening of the calendar: a progress hero with a
single highlighted step, a booking-page side panel, a publish confirmation, a booking-page manager
and embed instructions. Today the owner gets a four-row inline-styled "Get started" card
(`SetupChecklist.tsx`) above the stats, publishing is one unconfirmed click, the page's edit link
only exists in the response of the publishing `POST`, and nothing tells an owner who already has
bookings that their setup is incomplete. This change builds that experience on the real data
(`SetupService`, `PaymentSettings`, `BookingPage`) without ever shipping the concept's simulation.

## What Changes

- **Backend**
  - New `GET /setup` (admin) is the single source of setup truth: completion flags, `has_bookings`
    (complete dataset, never "today"), payment flags, a `booking_page` object with a
    permission-checked `edit_url` (read-only — never publishes), owner/business profile, a
    services summary and the weekly-hours summary. `GET /dashboard` stops embedding `setup` (C3 kept it; C4 removes it with the legacy checklist).
  - `POST /setup/booking_page` (publish) now returns the same `booking_page` shape plus
    `created: bool`, runs under an advisory lock so two tabs cannot create two pages, and keeps
    reusing an existing page.
  - Model scope `Booking::notExpired()` (reuse C3's if already added), `BusinessProfile::ownerName()`.
- **UI** (new shared module `ui/src/shared/setup/`, used by Dashboard, Services and Settings)
  - Owner-state derivation (`new`/`payments blocked`/`ready to publish` as one setup hero with a
    next step; `first booking`; `established`, which covers quiet days; `incomplete with bookings`
    → narrow warning). Completion rule `has_service && has_availability && has_booking_page &&
    !payments_blocked`.
  - `SetupGate` (loading → skeleton, load error → retry, setup hero, first-booking view, otherwise
    renders the regular dashboard), `SetupWarning`, `BookingLinkTools` (Copy booking link + chevron).
  - Guided return: `?step=service|hours|payments` + "Back to setup" bar on Services and Settings,
    automatic return after a successful save that completes the step.
  - Booking page manager, publish confirmation, "Booking page created / found", preview and embed
    instructions dialogs (one `Dialog`, switched by view), reachable from the dashboard hero/side
    panel/header chevron and Settings → Booking form.
  - New molecule `ArtBanner` (coast-art header used by the hero, first-booking hero and dialogs).
- **Removed**: `features/dashboard/components/SetupChecklist.tsx`, `features/dashboard/setup.ts`
  (+ test), `useCreateBookingPage` in `features/dashboard/api.ts`.

## Non-goals

- Dashboard body (greeting, hero session, agenda, calendar, stats) — C3. This change only provides
  the gate/warning/link-tools seam C3 mounts.
- Services editor, Settings sections/Stripe dialog/booking-form design selector, Bookings empty
  states and the New booking dialog — C5/C9/C6. This change adds only the hooks they must keep
  (`step` return bar, `new=1`, setup invalidation) to the *existing* screens.
- The block-editor mock (`?open=block`, `block-editor.png`): reference only; production uses the
  native WordPress editor. Improving the block's editor placeholder belongs to C11.
- Shortcode `design` attribute, per-embed design override (C11). No manual page template picker,
  no unpublish/delete page from the plugin, no multiple booking pages.

## Impact

- **PHP**: `SetupService`, `BookingPage`, `SetupController`, `DashboardService` (drops `setup`),
  `Booking` (scope), `BusinessProfile`, `routes/api.php` (`GET /setup`). Integration tests
  `SetupChecklistTest` (updated), new `SetupEndpointTest`.
- **UI**: new `ui/src/shared/setup/`, `components/molecules/ArtBanner`, `queryKeys.setup`,
  invalidation in booking-types/settings/bookings `api.ts`, `queryClient` inline-error opt-out,
  Services/Settings/Bookings small hooks, Dashboard mounts the seam. Jest for `lib/`.
- **Tests**: PHP integration, Jest, Playwright (`admin-get-started`, `admin-settings-payments`
  updated; new `admin-onboarding`), visual pairs + setup-state fixture in `tests/visual`.
- **Migrations / uninstall**: none (no new tables, options, meta or cron). `booking_page_id`
  option is existing and already removed by `uninstall.php`.

**V8 reference implemented**: `index.html?demo=start|blocked|ready|empty|quiet`,
`index.html?open=page|embed` (`?open=block` = reference only), `admin.js`, `admin.css`
(setup/launch/page-dialog/copy-band/setup-return rules), `preview.js` (state table);
`first-setup.png`, `setup-mobile.png`, `first-booking.png`, `booking-page.png`, `block-editor.png`
(reference), `payment-setup.png` (the Stripe dialog itself is C9; this change links to it),
`empty-bookings.png` (Bookings empty state is C6; this change supplies its "Booking page" trigger).

**Depends on**: C3 `v8-dashboard` (dashboard page/header the seam mounts into), C1
`v8-design-system` (components, tokens, `Dialog`, `CopyField`, `Notice`, visual harness), C2
`eloquent-query-layer` (scope style). Runs before C5/C6/C9, which must keep the contracts listed in
design.md "Cross-change contracts".
