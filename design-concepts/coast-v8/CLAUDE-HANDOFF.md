# Solo Booking · Coast V8 admin handoff

## Start here

Implement Coast V8 for a single business owner in the existing plugin at `wp-content/plugins/solobooking`. Preserve the native WordPress sidebar, toolbar, capabilities, navigation and existing data. This file covers the admin screens. See [Frontend handoff](./FRONTEND-HANDOFF.md) for the three visitor designs, the design selector and public booking flow.

1. Open [the dashboard](./index.html) and [the state gallery](./index2.html) through the local site. Use the gallery’s **Start setup** once, then review **Dialogs** and **Feedback & recovery**. Follow [README.md](./README.md) for individual actions, field behavior and existing component names.
2. Treat the interactive pages as the design reference. PNGs in this folder are visual checkpoints. Prefer the default layout with the plugin top bar off, statistics on, coastal artwork on and normal motion unless the OS requests reduced motion. The optional [top bar](./index.html?bar=1) illustrates a variant.
3. Build with the plugin’s React, TypeScript, existing API client, query hooks and translated strings. Keep the simulator, example contact data, `sessionStorage`, sample clock, review links, layout switcher, and `index2.html` out of the plugin. Preserve existing server validation, status transitions and confirmation requirements.

## Map the six screens

Paths below are relative to the plugin. Start at `ui/src/config/routes.tsx`, `classes/Menus` and `routes/api.php`. Keep the legacy `/options` redirect to `/settings`. Admin routes below use the existing `solo-booking/v1` REST namespace.

| Screen and route | Reference | Existing data and integration work |
| --- | --- | --- |
| [Dashboard](./index.html) · `/dashboard` | `preview.js`, `motion.js`, `statistics.js`, `admin.js` | `GET dashboard` supplies setup, counts, today, upcoming and seven days of trends. Reuse `ui/src/features/dashboard`. Support reporting windows and calendar dates beyond the current response. |
| [Services](./services.html) · `/booking_types` | `services.js`, `catalog.js` | Use the `booking_types` resource and `ui/src/features/booking-types`. Keep the first grapheme and stable color as the tile. Hide booked services. Duplicate as an inactive draft. |
| [Bookings](./bookings.html) · `/bookings` | `bookings.js`, `booking-editor.js` | Use `bookings`, `GET admin/slots`, `GET bookings/export`, `PATCH bookings/{id}/cancel` and `POST bookings/{id}/mark_paid`. Reuse the existing booking editors and slot picker across screens. |
| [Clients](./clients.html) · `/clients` | `clients.js` | `GET clients` and `GET clients/bookings`. Keep a booking-derived profile. Book again pre-fills contact and an active service. Ask for a time and leave old notes behind. |
| [Payments](./payments.html) · `/payments` | `payments.js` | `GET payments` plus the dedicated booking cash action. Keep each real payment ID. The example models one payment per booking. Show multiple attempts if returned. The preview provides no charge or refund action. |
| [Settings](./settings.html) · `/settings` | `settings.js`, `preferences.js` | `GET/POST options`, `GET/POST schedule_exceptions` and `DELETE schedule_exceptions/{id}`. Preserve settings search, seven groups, saved-versus-draft state and unsaved indicators. |

## Setup and booking page

Drive the experience from `dashboard.setup` via `ui/src/features/dashboard/setup.ts` and `components/SetupChecklist.tsx`. Server logic lives in `classes/App/Services/SetupService.php` and `PaymentSettings.php`. Wait for the setup request to resolve before showing a checklist.

| Owner state | Show | Next action |
| --- | --- | --- |
| [New owner](./index.html?demo=start) | Progress, a single highlighted step and a small page preview | Reuse New service, then Settings → Availability. Return to setup after a successful guided save. A hidden service or empty schedule leaves the step open. |
| [Payments blocked](./index.html?demo=blocked) | A required payment step only when `payments_blocked` is true | Enable cash or finish Stripe including the webhook secret. A positive deposit with neither method blocks paid bookings. Stripe otherwise stays optional. |
| [Ready to publish](./index.html?demo=ready) | Review the page and explain the WordPress change | Confirm explicitly, disable repeat submission and keep the setup intact on failure. |
| [Ready for a first booking](./index.html?demo=empty) | Share the existing link, manage the page or add a manual booking | Switch to the populated dashboard after the first record. |
| [Established, quiet day](./index.html?demo=quiet) | Regular dashboard, empty agenda, history and analytics | Base first use on the complete dataset. Zero bookings today or a filtered empty list alone must never trigger onboarding. |
| Existing bookings with incomplete setup | Keep the schedule visible with a narrow warning | Link to the missing step. Recheck setup on changes to services, availability, page or payment methods. |

- Use `has_service`, `has_availability`, `has_booking_page` and `!payments_blocked` as the completion rule. Use `payments_ready` for Stripe status.
- Use `booking_page_url` for copy and view. The adjacent chevron and **Settings → Booking form** lead to the same [page manager](./index.html?open=page). Offer a selectable text fallback when clipboard access fails.
- Only after confirmation, use `useCreateBookingPage` in `ui/src/features/dashboard/api.ts`. `POST setup/booking_page` calls `BookingPage::ensure()`, which can reuse a published page or create one. Reconcile `url` and `edit_url`, invalidate dashboard data and handle an existing page without implying a duplicate was created.
- The current setup response lacks a persistent edit link. Supply a permission-checked edit URL for existing pages via a read response. Hide Edit when unavailable. Never call a publishing endpoint to obtain an edit link on page load.
- [Embed instructions](./index.html?open=embed) cover the registered `solo-booking/booking-form` block and `[solo-booking]`. Follow `ui/src/blocks/booking-form/index.tsx`. The [editor mock](./index.html?open=block) represents the native WordPress editor. Use the native editor in production. The service summary links to the selected visitor form. The design selector lives in Settings → Booking form.

## Data gaps to resolve before release

- **Calendar and reporting** — `DashboardService.php` currently returns ten upcoming records and seven local days of trends. Query the visible calendar interval independently of list pagination. Support inclusive business-local start and end dates for the selected statistics period. Zero-fill missing days. Count bookings by creation date and net receipts by completion date after partial refunds. Keep amounts in integer minor units and use the plugin money helpers.
- **Lists and exports** — Apply filters, date bounds and sorting before pagination. Return totals for the full match. The week display and payment charts need full-period data. Extend client and payment export support if keeping the proposed CSV actions. Never export just the visible page. Preserve existing booking export protections.
- **Scheduling** — Combine today's appointments with upcoming appointments to find the current session. Recompute on minute boundaries, visibility changes and business-local midnight. Refresh authoritative data on focus and successful mutations. Recheck availability server-side on submission. Preserve client input when a slot disappears. Overlapping bookings, buffer time, notice, time off and booking limits are server decisions.
- **Cross-screen updates** — Invalidate affected dashboard, bookings, slots, clients and payments queries after changes. Refresh services and setup after catalog changes. Confirm pending cash through the existing cash action. Display client and payment details only to authorized admins.
- **Settings** — Keep one visible draft across sections. Save options and date exceptions using their own endpoints. Reconcile partial success, preserve failed fields, and avoid replaying successful exception creates on retry. Warn before leaving a dirty form. Use server-provided template defaults. Keep credentials write-only and out of browser storage.

## Layout and interaction

`style.css` and `motion.css` define the shared system. Page styles refine individual views. `admin.css` covers setup, empty states and page management. Use reusable page headers, panels, filters, form rows, status badges, dialogs and notices within a plugin-scoped root. Exclude the prototype’s simulated WP frame and body styles.

- **Geometry** — Center the workspace at a maximum width of 1,350 px inside WordPress. The broad layout uses 44 px side margins, a 22 px gap, 18 px card radii and typically 23 × 26 px card padding. Match the responsive breakpoints in the CSS. Stack secondary panels below the primary task when space is limited.
- **Typography and color** — Inter at 14 px for base text, Literata Medium sparingly for editorial headings. The concept borrows local theme fonts. Bundle approved font assets with licenses or use suitable fallbacks so production works independently of the active theme. Use `#202925` text, `#68716d` secondary text, `#176655` green, `#183f37` primary actions, `#f6f6f3` background and white panels. See `.panel` for the low-contrast outline and shadows. Keep artwork decorative.
- **Feedback** — Use in-place loading and a retry action. Distinguish missing data from no search matches. Clear filters without losing records. Keep errors close to the action and announce them. Use a brief status message for success. Disable duplicate actions during work. Only offer Undo when the operation can be safely reversed.
- **Accessibility** — Keep visible focus rings, labeled icon buttons, keyboard-accessible tooltips, Escape dismissal and focus return. Avoid shifting row geometry on hover. Respect reduced motion, keep the countdown readable without animation and avoid minute-by-minute screen-reader interruptions. Use localized text, dates, currency and plural forms.

## Verification

Run `node design-concepts/coast-v8/verify.cjs` from the project root against the local site with the plugin’s existing Playwright dependency and Chromium installed. `WP_ORIGIN` overrides the site origin and `CHROMIUM_PATH` selects a browser executable. This script exercises the static concept only. It checks gallery destinations, the page manager and block, setup through the first booking, failed publishing and saving, payment setup, slot conflicts and six load retries.

For the implementation, repeat these journeys against test WordPress data. Verify the normal and folded menus at 1920 × 972, 1366 × 768, 1024 px, 820 px and phone widths. Check keyboard navigation, zoom, reduced motion and long translated labels. Test the actual plugin’s permissions, real API failures, pagination, time zones, DST transitions and payment restrictions separately. Never ship the preview’s fixture values, review-only controls or fake success responses.
