# Coast V8 redesign — implementation roadmap

Branch: `feat/coast-v8` (cut from `feat/redesign`). Reference: `design-concepts/coast-v8/`
(interactive concept = source of truth, PNGs = checkpoints). Gap audit: [V8-AUDIT.md](./V8-AUDIT.md).

## Goal

Ship the Coast V8 admin (six screens + onboarding) and the three visitor form designs
(Coast, Bloom, Tempo) on the existing plugin, release-ready: same data, same server rules,
native WordPress shell, no theme bleed into the visitor form.

## Ground rules (apply to every change)

1. **One change at a time.** Each OpenSpec change is proposed → reviewed → implemented →
   verified → archived → pushed before the next one starts.
2. **Definition of done** for a change:
   - every task in `tasks.md` checked; `openspec validate <change> --strict` passes;
   - PHP: `composer lint`, `composer test`, `composer test:integration` green;
   - UI: `npm run typecheck && npm run build && npm run lint:js && npx wp-scripts test-unit-js` green;
   - e2e: the whole Playwright suite green (existing specs updated when the UI they drive changed);
   - visual: `tests/visual` comparison captured against the V8 reference at 1920×972, 1366×768,
     1024, 820 and 390 px and reviewed; deviations listed in the change's `design.md`;
   - code review pass (correctness + CLAUDE.md rules) with findings fixed;
   - archived with `openspec archive`, committed and pushed to `feat/coast-v8`.
3. **Never ship concept-only things**: the simulated WP shell (`shell.js`), sample clock,
   `sessionStorage` fixtures, review switchers, `index2.html`, fake success responses.
4. **Server stays authoritative**: availability, conflicts, buffers, notice, status transitions,
   cancellation eligibility, money. The UI never infers permission or price on its own.

## Architecture decisions

### Backend (Laravel-style, extended)
- Keep Controllers thin, Services own logic, Models own queries. New query needs (date bounds,
  filters, sorting, totals, period aggregates) become **model scopes** and **QueryBuilder**
  features (`when()`, scope calls, sortable whitelists, `where_date_between`, filtered
  `paginate()` totals) — not raw SQL in services. Introduced once in C2 and reused.
- Business-local reporting periods go through one helper (`Support\Period`) that turns
  inclusive local dates into UTC bounds and zero-filled day series.
- Money stays integer minor units (`Support\Money`); time parsing stays in `TimezoneService`.

### Admin UI
- **Native WP shell**: the plugin renders inside `#wpbody-content`; the WP sidebar, toolbar and
  folded menu stay. All plugin styles are scoped to the app root; nothing leaks into WP chrome
  and WP admin form styles do not leak in.
- **Design system** in `ui/src/design-system/` — tokens (CSS custom properties, `--sb-*`) mapped
  into Tailwind v4 `@theme`, bundled fonts (Inter, Literata Medium for admin headings, Cardo for
  visitor display type; OFL licences shipped), motion tokens honouring `prefers-reduced-motion`.
- **Atomic components** in `ui/src/components/{atoms,molecules,organisms}` — presentational,
  no data fetching, documented props. Shadcn/Radix primitives stay in `components/ui`.
- **Feature folders** in `ui/src/features/<screen>/`: `index.tsx` (page), `api.ts` (TanStack
  Query hooks), `components/`, `lib/` (pure logic with Jest tests). Features import from
  components/lib, never from each other; cross-feature pieces (booking editor, slot picker)
  move to `ui/src/shared/` when a second screen needs them.

### Visitor form
- One booking **flow** (state, validation, availability, payment, confirmation) shared by
  three **designs** (`frontend/designs/{coast,bloom,tempo}`) that are layout shells only.
- Rendered in a closed Shadow DOM with its own reset and tokens; fonts registered in document
  scope under unique family names; container queries against the embed width; a theme-isolation
  e2e test runs the form inside a deliberately hostile theme stylesheet.
- Design chosen by the validated `form_design` option (coast|bloom|tempo, Coast fallback);
  optional per-embed override via block attribute / shortcode attribute.

## Phases and changes

| # | Change | Scope | Depends on |
|---|---|---|---|
| C1 | `v8-design-system` | Tokens, fonts, motion, scoped admin root inside native WP shell, atoms/molecules restyled to V8 (button, icon button, badge, avatar, panel, page header with date/icon tile, tabs, search, toggle, select, inputs, dialog, drawer, menu, tooltip, toast, notice, empty/error/loading states, pagination, coastal artwork, layout-preferences popover), V8 fixture seed and visual-comparison harness | — |
| C2 | `eloquent-query-layer` | Scopes, `when()`, sortable whitelists, date-range filters, filtered totals, `Support\Period` + zero-filled series | — |
| C3 | `v8-dashboard` | Greeting header, up-next hero + countdown, later-today agenda with gaps, month calendar with booking dots and hours, needs-attention, statistics strip with periods, Play my day | C1, C2 |
| C4 | `v8-onboarding` | Setup states (new, payments blocked, ready to publish, first booking, quiet day, incomplete with bookings), booking page manager, publish confirmation, embed instructions, persistent edit link | C3 |
| C5 | `v8-services` | Catalog table, tabs/search, detail panel (time on calendar, deposit math), editor, duplicate as hidden draft, hide vs delete, client preview | C1, C2 |
| C6 | `v8-bookings` | Agenda by day, week timeline panel, filters/search/sort, booking drawer, new booking with slot picker and conflict recovery, CSV export of full match | C1, C2 |
| C7 | `v8-clients` | Sortable client table, Returning / No next booking filters, profile drawer, book again, export | C6 |
| C8 | `v8-payments` | Period picker, status tabs, payment list with booking/client, activity chart, method totals, cash to collect, payment details, export | C6 |
| C9 | `v8-settings` | Seven sections, `/` search, one draft with dirty markers, Ctrl/Cmd+S, discard, client preview, availability editor (split/copy/time off/custom hours/7-day preview), rules, booking form design selector, notifications, template editor with variables and preview, partial-save reconciliation | C1 |
| C10 | `v8-visitor-forms` | Coast, Bloom, Tempo on one flow; all states (single/free/unavailable/conflict/declined/blocked/error/success/manage); theme isolation; container queries | C1, C9 |
| C11 | `v8-integrations` | Booking-form block (design attribute, editor preview), shortcode `design` attribute, Stripe connection status/setup flow without exposing secrets | C9, C10 |
| C12 | `v8-release-qa` | Cross-screen visual sweep at all breakpoints, a11y (axe, keyboard, focus), reduced motion, long translations, POT, readme + WP.org screenshots, release zip install/uninstall | all |

Deferred past this release (unchanged): Google Calendar sync, customer self-reschedule,
optional plugin top bar variant.

## Testing strategy

| Layer | Tooling | What |
|---|---|---|
| PHP unit | PHPUnit | Period math, money, pure helpers |
| PHP integration | wp-phpunit + MySQL | Every new/changed endpoint: auth, filters before pagination, totals, sorting, period aggregates, DST |
| UI unit | Jest (`wp-scripts test-unit-js`) | Pure feature logic in `lib/` (countdown, gaps, deposit math, draft diffing, search index) |
| e2e | Playwright | Journeys from the handoff against real WordPress data |
| Visual | Playwright (`tests/visual`) | Plugin vs V8 reference side-by-side + regression baselines with frozen browser clock |
| A11y | axe-core in Playwright | Each screen and the three visitor designs |

## Decision log (lead)

| # | Question (from V8-AUDIT §12) | Decision |
|---|---|---|
| D1 | "Pending", Needs attention, Confirm booking | Keep server semantics: `pending` = card checkout in flight (expires after 30 min); cash bookings are `approved` with a pending payment. No manual-approval feature and no new confirm endpoint. **Needs attention** = pending (in-flight) bookings + past appointments whose cash is still uncollected. The only owner action is the existing **Mark as paid** (`POST bookings/{id}/mark_paid`). Upcoming cash appears under Payments → **Cash to collect**. The Bookings **Pending** tab filters `status=pending`. |
| D2 | Layout preferences persistence | Per-user user meta, delivered in the localized admin config, saved via a small admin REST endpoint. |
| D3 | Fonts | Inter (UI), Literata Medium (admin editorial headings, from TT5, OFL), Cardo (visitor display type). All bundled with licences and registered in document scope under unique family names. |
| D4 | `timezone_mode`, `buffer_before` | `timezone_mode` is kept, in Booking form. *Revised:* `buffer_before` is stored but never enforced by the slot engine (found while authoring C9), so it gets no UI. Enforcing it would be a separate change to concurrency-critical code and is deferred. |
| D5 | Plugin top bar variant | Not built. |
| D6 | Dialogs vs drawers | Follow V8 per screen. Shared organisms provide both. |
| D7 | Page sizes | `per_page` request param on every list. UI defaults follow V8 (grouped agenda shows a day-bounded page). The server caps it at 100. |
| D8 | RTL | Use logical CSS properties in admin and visitor CSS and never force `direction:ltr`. |
| D9 | Visitor CSS | Own scoped stylesheet per design inside the shadow root (`all: initial` container, px units, `@container` queries), sharing tokens only. The admin `input.css` is no longer imported into the visitor bundle. |
| D10 | Heavy assets | `coast.png` is re-encoded (WebP with a PNG fallback, target < 300 KB). Artwork is decorative (`aria-hidden`, empty alt). |
| D11 | Payment receipts | C8 adds `paid_at` and `refunded_amount` columns to payments (migration, backfill, uninstall) for SQL period reporting. |
