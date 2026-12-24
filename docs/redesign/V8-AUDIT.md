# Coast V8 — Gap Audit

Branch `feat/coast-v8`. Reference: `design-concepts/coast-v8/` (interactive HTML/CSS/JS + PNG checkpoints).
Audited against the running plugin (WP 7.x @ 127.0.0.1:8080, fixture data: 1 service, 0 bookings, 1 page `Book` with `[solo-booking]`/block) and the PHP/TS source.
Screenshots (1920×972 @1x) are in `/tmp/claude-0/s/568823212119/scratchpad/audit/current-*.png` (list at the end).

> Fixture note: the live site has **no bookings/clients/payments**, so current-screen PNGs show empty states. Behaviour of populated screens was verified from source.

---

## 0. Executive summary

V8 is a **full visual + behavioural redesign** of six admin screens, an onboarding flow, a booking-page manager, a 7-section settings app with search/draft/preview, and three visitor-form designs. The plugin already has the right bones (Laravel-style PHP, TanStack Query features, closed Shadow DOM form, money in cents, `SetupService`, `BookingPage::ensure()`), but:

**Biggest gaps (ranked):**

1. **Server query layer is the critical path.** Every V8 list screen needs filters/sort/date bounds/per-page/totals applied *before* pagination, plus aggregate endpoints (stats by period, week timeline, calendar month, payments summary). Today: `bookings` = status+search only; `clients` = search only, fixed sort; `payments` = bare `Payment::query()->paginate()` (no booking/client/service join, no filters); `dashboard` = 7-day trends, 10 upcoming, no calendar/period; `booking_types` = bare paginate, no `bookings_count`.
2. **`Payment` has no booking link.** The join is one-way (`sb_bookings.payment_id → sb_payments.id`). V8 payments rows need client/service/appointment/price/deposit/remaining → requires a join model/relation (`Payment::booking()` hasOne by `payment_id`) and a `PaymentQuery` scope. No migration required (`idx_payment_id` + FK already exist via `HardenSchema`).
3. **Customer form isolation is already leaky (verified).** Injecting a hostile theme (`html{font-size:10px}`, `#solo-booking{letter-spacing,text-transform,text-align,line-height,color,font-family}`) visibly breaks the current form (uppercase, tracked, centred, rem-scaled to ~320px wide) — see `current-customer-form-hostile-theme.png`. Cause: inheritable properties cross the shadow boundary and Tailwind is **rem-based**. V8 solves this with `.container{all:initial; container: solo / inline-size}`, px units and `@container solo` queries. The three designs therefore cannot be done as a Tailwind-class tweak; the form needs its own scoped CSS (V8 `visitor.css`, 1.6k lines) + design system.
4. **Semantic mismatch: "Pending / Needs attention / Confirm booking".** V8 treats `pending` as an owner-approval queue. In the plugin `pending` = *card payment in flight, auto-expires after 30 min*; cash bookings are created `approved` with a `pending` payment; spec `admin-bookings` forbids admins setting Pending; there is **no confirm endpoint**. Needs a product decision before the dashboard “Needs attention” panel, “Pending” tab and “Confirm booking” button are built (see §4/§5 open questions).
5. **Admin shell/CSS.** `body.sb-app` rules in `input.css` are **dead** (class is never added; verified `document.body.className`). WP sidebar/admin bar are actually preserved today (good, matches V8) but styling relies on 303 inline `style={{}}` attributes across 39 files, high-specificity `#solo-booking …` hacks and `!important`, a global `::-webkit-scrollbar` rule and un-layered tokens on `:root`. WP submenu “current” highlight does not follow hash routes. Fonts: V8 needs Inter + Literata (concept borrows them from WP default themes — **not bundled**); plugin uses `system-ui` at WP's inherited 13px (V8 = 14px Inter).
6. **Settings is a different app**: 5 tabs → 7 sections with search (`/`), one cross-section draft, per-section dirty dots, Ctrl+S, discard, client preview, email preview, form-design selector, guided `?step=` return flow. New options needed: `form_design`; owner name already exists (`name`). `buffer_before`/`timezone_mode` exist server-side but have no UI in either design (decision needed).
7. **Dashboard** needs: greeting + owner name, “Up next” hero with live countdown, Later-today agenda with free-gap rows, month calendar with booking dots, pending/attention list, period statistics (7d/30d/month/last month/custom) and “Play my day” dialog — most need new data (`/dashboard` extensions) and a minute-tick clock hook with visibility/midnight recompute.
8. **Persistence of layout prefs** (sliders popover: top bar, statistics, coastal background, section icons, reduce motion) — concept uses `sessionStorage`; plugin needs a real store (user meta via REST vs `localStorage`) — decision needed.
9. **Motion/a11y**: plugin has **zero** `prefers-reduced-motion` handling today; V8 has OS + manual toggle across ~16 keyframes. Concept is LTR-physical CSS (left/right) and forces `direction:ltr` on the visitor container — conflicts with the plugin's shipped `-rtl.css` builds.
10. **Test debt:** existing Playwright e2e/Jest/PHPUnit assert old DOM; visual-comparison harness (concept PNGs) does not exist.

**Risk of scope**: ≈ 1.6k+3k lines of concept CSS and ≈ 200 KB of concept JS to port into a typed, componentised React codebase; concept data/logic (client grouping, period maths, slot generation, payment state mapping) is duplicated client-side in the prototype and **must not** be ported — server owns it.

---

## 1. (a) Global shell & design system

### What V8 shows / does
| Item | V8 reference | Detail |
|---|---|---|
| WP chrome | `index.html` `#wpadminbar`, `#adminmenumain` | **Native WP sidebar + admin bar preserved**; the concept simulates them via `shell.js` (NOT to implement). Submenu item for the current screen is bold/white (`Dashboard`, `Bookings`, `Settings`…). Folded menu variant must work (`#collapse-button`). |
| Root | `main#coast` > `.workspace` | max-width **1350px**, centred, side margins **44px**, gap **22px** (`--gutter`), `padding-top` aligned under admin bar. Background `#f6f6f3` + optional “coastal background” art (`assets/coast.png`-derived wave lines). |
| Tokens (`style.css` `#coast{}`) | `--ink #202925`, `--muted #68716d`, `--faint #e8e9e6`, `--green #176655`, `--paper #fff`, `--orange #d8562d`, `--gutter 22px`; primary button `#183f37` | Status palettes: green/amber/inactive/red badges; avatar pastel palette from `catalog.js` (8 colours, keyed by service id). |
| Typography | `style.css` lines 1-10, `#coast h1/h2` | **Inter** 14px body (variable 100-900), **Literata Medium (500)** for editorial headings (h1 ≈ 28px, section titles). Fonts are `url('../../wp-content/themes/twentytwentyfour|five/…')` — i.e. **borrowed from WP default themes; not shipped**. |
| Panels | `.panel` | `border-radius:18px; padding:23px 26px; outline:1px solid #2a302414; box-shadow:0 1px 2px #28261f06, 0 5px 15px #28261f04; overflow:hidden; background:#fff`. |
| Buttons | `#coast button`, `.primary`, `.plain`, `.icon`, `.mini`, `.chip`, `.switcher` | Default outlined white button; `.primary` filled `#183f37`; `.plain` text link-button with arrow; `.icon` 36px square; `.danger`; hover/active/`:focus-visible` rings; `button:active` press transform. |
| Page header | `header` in every page | `.paper` “date stamp” tile (WED/16) on Dashboard/Bookings, `service-mark` SVG on Services, icon tile on Settings; `h1` + `#summary` live subtitle (`aria-live=polite`); right side `#header-tools .actions` (prefs switcher, secondary action(s), primary action). |
| Layout prefs popover | `.preferences > .switcher` (sliders icon) → `#settings` `<h2>Dashboard layout</h2>` | 5 checkboxes: **Plugin top bar** (`#use-bar`, shows `#brandbar` crumb bar), **Booking statistics** (dashboard only), **Coastal background**, **Section icons** (dashboard only), **Reduce motion**. Label = “Dashboard layout” on dashboard, “Page layout” elsewhere; stats/icons hidden on other pages. `aria-expanded/controls`, Esc closes, focus return. Persisted by `preferences.js`/`motion.js` in `sessionStorage` (concept only). |
| Shared UI | `modal()` (native `<dialog id="modal">`), `#toast[role=status]`, `#detail-tip`, `.chip` filter chips, `.badge.green/amber/inactive`, `.avatar`, `.counter`, `.empty` states, `.line.form-actions`, `dl` receipt lists | Dialog open/close animation, focus return, `Escape`. Toast bottom-centre, brief. |
| Motion (`motion.css`, `style.css` 1670+, per-page) | keyframes: `arrive coast-appear coast-enter coast-pulse coastBreathe coastStep date-in fill-meter grow-bar growBar guide ink-check rotate sail sparkle stamp unfold breathe` | Staggered reveal on page load, sparkle/“glints” on hero, count-up numbers, bar grow, sailboat in “Play my day”, check-mark ink, 18ms-per-bar delays. `motion.js: calm = prefers-reduced-motion || #reduce-motion`. |
| Breakpoints | see §10 | 1350 / 1250 / 1200 / 1100 / 1000 / 782 (WP) / 760 / 630 / 600 + `max-height:840px` density rule. |

### What the plugin has
- Entry `ui/src/index.tsx` → `HashRouter`, `AppLayout` (empty fragment `<>{children}</>`), 6 routes (`config/routes.tsx`) + `/options→/settings` legacy redirect (keep).
- Tokens `--sb-*` in `input.css` (`:root,:host`), warm-orange accent (`oklch(.68 .13 52)`), `.sb-btn*`, `.sb-card`, `.sb-page` (no max-width: computed `none`), `.sb-grid-*`, Radix/shadcn primitives in `components/ui`, atoms/molecules (`PageHeader`, `StatCard`, `DataTable`, `SideDrawer`, `ConfirmDialog`, `Badge`, `Avatar`, `Pagination`, `TabBar`, `StateViews`, `Skeleton`).
- WP sidebar + admin bar **are visible** and not hidden (screens confirm); `#wpcontent` keeps WP's 20px left padding, so the app's own `#f7f5f2` background sits inside a 20px WP-grey gutter (`current-dashboard.png` left edge).
- Root: `#solo-booking{min-height:100vh}` → page is taller than viewport by the 32px admin bar (vertical scrollbar even on short pages).
- `PageHeader` is eyebrow+h1 with inline styles; no stamp tile, no live subtitle, no prefs popover.
- Fonts: `system-ui` stack; base 13px inherited from WP.

### Gap
**UI gaps**
- New design system layer (tokens, panel, button, badge, avatar, chip, dialog, toast, tooltip, empty/loading/error states, form row) replacing/aliasing `--sb-*` and warm-orange palette; Literata/Inter font bundling; 14px base; 1350px container; 44px margins; coastal artwork decoration; page-header with stamp/summary/actions.
- Layout-prefs popover + provider (`data-*` attributes on root driving art/icons/stats/bar/motion), reduced-motion handling.
- Optional “plugin top bar” (`#brandbar`) variant.
- WP submenu active-state sync with hash routes (currently submenu slugs are `solo-booking#/dashboard`, `…#/booking_types`, … and WP highlights by `page=` only → always “Dashboard”; V8 PNGs show the correct item bold).
- Modal pattern: V8 uses centred dialogs for booking/payment/client/service editors; plugin uses right-side `SideDrawer` (`vaul`/custom) for bookings, new booking and clients. Needs decision: re-skin drawers vs port to dialogs (V8 is the spec → dialogs; mobile = full-screen sheet).
- Unused/legacy: `AppLayout` is an empty shell — natural home for the new shell (prefs provider, setup-return bar, toaster).

**DATA/API gaps**
- Persisted layout prefs: new store. Options: user meta via `GET/PUT preferences` (per admin user, cross-device) or `localStorage` (no server work, per-browser). `OptionService::ALLOWED` is site-wide (wrong scope).
- Setup-return flow (`?step=service|hours|payments` + “Back to setup” bar): client-only routing state; no API.

**Risks / open questions**
- Q: user-meta vs localStorage for prefs? Q: build the plugin top bar variant (V8 default is OFF)?
- Hash-router + WP highlight: use `admin_footer` script or a `current`-class effect in `AppLayout` (touches WP DOM) — keep it tiny.
- Admin notices from other plugins render above the app; reserve space / move `.notice` into the workspace container (V8 shows none).

---

## 2. (b) Dashboard — `index.html`, `preview.js`, `motion.js`, `statistics.js`, `admin.js`

### What V8 shows / does
| Region | Behaviour |
|---|---|
| Header | `.paper` stamp (`WED / 16`), `h1` “Good morning, {firstName}” (greeting by local hour), `#summary` “4 bookings today · 3h 15m with clients”; actions: prefs switcher, **Copy booking link** (`data-admin=copy-link`) + adjacent chevron → Booking page manager, **New booking** primary. |
| Hero `.panel.next` | Eyebrow with phase dot: “Up next in 15 min” / “In session · 12 min left” / “Next booking tomorrow” (`#phase` + `#countdown`, `aria-live=off`, outer region polite), client name (Literata), time range + service, **View booking** and **Play my day** (opens `<dialog id="tour">`). Coastal art + `.glints` sparkle layer; session progress state; confetti-like `celebrateReview` when Needs-attention is cleared. Recomputes on minute boundary, `visibilitychange`, local midnight. |
| Agenda `.panel.agenda` | “Later today” list (time+duration, avatar initials, name, service, status badge, price or “Free”, chevron) with **free-gap rows** (“+ 1h 30m open”) computed from gaps ≥ threshold; “All bookings →”. Switches title to tomorrow/next day when nothing is left today (`#agenda-title`). Empty states. |
| Calendar `.panel.calendar` | Month grid (Mon-first in concept; must follow `start_of_week`), prev/Today/next, selected-day highlight, **dot under days with bookings**, clicking a day opens Bookings filtered to that day (`openBookings(hash)`), footer “Booking hours 9:00 AM – 5:00 PM · Edit” → Settings → Availability. |
| Needs attention `.panel.pending` | Counter + list of pending bookings (avatar, name, “Tomorrow at 10:00 AM”, amber Pending badge) → opens booking dialog; clearing the list triggers a celebratory state. |
| Stats `#stats` | Period dropdown (`#ranges`: Last 7 days, Last 30 days, This month, Last month, Custom dates → date-range modal with validation) with URL `?range=&from=&to=`; “New bookings” count + micro bar chart (≤ 8 buckets), “Payments received” total + area sparkline, **View breakdown** modal (daily/bucket table). `aria-label`s embed range. |
| Play my day dialog | Step-through of today's sessions with sailing-boat timeline (`.course`, `#trail`, `.vessel`), prev/next, play/pause auto-advance, `←/→` keys, jump by clicking timeline, per-stop scene (client, time, service, notes); respects calm motion. |
| Setup (see §3) | Replaces the regular dashboard until `firstRun()`; narrow warning bar when bookings exist but setup incomplete. |
| States | `index2.html` gallery: start/blocked/ready/empty/quiet/active; loading skeleton + retry (`loading.png`, `retry-load.png`); “quiet day” (no bookings today ≠ onboarding). |
| Responsive | ≤1350 tighter; ≤1200/1100 stack; ≤1000 single column (hero, agenda, calendar, attention, stats stacked); ≤782 WP mobile; ≤730/950 motion.css hero scaling; `max-height:840px` compaction. |

### What the plugin has
`features/dashboard/index.tsx` (336 lines): 4 `StatCard`s (Total / Confirmed / Pending / Revenue 7d + `Sparkline`), `UpcomingBookings` (10), `TodaySchedule`, dark “Your booking form” shortcode card + “Copy shortcode”, tip card, `SetupChecklist` (159 lines, inline-styled) + `setup.ts`. API `GET /dashboard` (`DashboardService::summary()`).

### Gap
**UI gaps**
- Entire layout replaced: greeting header, hero with countdown/phase machine, agenda with gap rows, month calendar, attention list, stats bar, Play-my-day dialog, period picker + custom-date modal + breakdown modal, art/glints/sparkle animations, skeleton + retry state.
- Copy action changes from `[solo-booking]` shortcode to **booking link** (`booking_page_url`) with clipboard fallback to selectable text.
- Needs a `useClock()` hook (minute tick, `visibilitychange`, business-local midnight) and `useDashboardRange()` (URL-synced).

**DATA/API gaps — `DashboardService` / `GET /dashboard`**
| Need | Current | Missing |
|---|---|---|
| Owner first name | — | `Option::get('name')` not in payload (frontend can read `/options`, but dashboard should return `owner: {name, business_name}` to avoid a 2nd request/flash). |
| Business-local “now”/today | server computes `today` internally | Return `now_local`/`today` + `business_tz` so the client clock is authoritative (avoid browser-TZ bugs, DST). |
| Current session / up next | `upcoming_bookings` = `start_utc >= now` limit 10; `today_bookings` all today | A booking **in progress** (`start<=now<end`) is in `today_bookings` but not `upcoming`. Needs “current or next” computed server-side or merged client-side from both lists; `present()` lacks `email/phone/description/payment status/buffer/booking_type_id/paid_amount`. |
| Buffer for gap rows | `present()` omits | add `buffer_minutes` (type's own, fallback default `buffer_after`). |
| Calendar dots for visible month | none | `calendar: {'Y-m-d': count}` for requested `month` (new query param `month=YYYY-MM`) independent of the 10-row list. `Booking::getBookedSlotsForMonth()` exists (slot guard shape) — new scope `Booking::countsByDay($from,$to)` recommended. |
| Needs attention list | `pending_bookings` count only | list of attention items (definition TBD, see below). |
| Stats by period | fixed 7 days zero-filled (`TREND_DAYS=7`, `trends()` loads *all* booking rows into PHP, **N rows → memory**) | params `from`,`to` (business-local, inclusive) or `range=`; zero-filled series; bookings by `created_at`, receipts by completion date (`data.paid_at ?? updated_at`) less `amount_refunded`; totals; return integer cents. Replace per-row PHP aggregation with `GROUP BY DATE(CONVERT_TZ())`-free approach (group in PHP by SQL-fetched minimal columns, or add `created_local_date`). Cap range (e.g. 366d) → 422. |
| Hours footer | — | return today's availability window from `availability`+`schedule_exceptions` (exists in `SlotGenerator`/`SlotService`; expose a `BusinessHours::forDate()`). |
| `setup` | `SetupService::status()` | OK, add `edit_url`, `booking_page_title` (see §3). |
| Existing keys `total_bookings/approved/pending/total_revenue` | used by current UI | become unused by V8 → deprecate (spec `admin-dashboard`: “Dashboard revenue is money received”, “Revenue nets out partial refunds”, “Timestamps are UTC” must be **retained** and extended to arbitrary ranges). |

**Open question (important)** — “Needs attention”: `BookingStatus::PENDING` in the plugin = card checkout in flight (expires, `ExpirePendingBookings`); cash bookings are `APPROVED` + payment `PENDING` (`BookingService::createFromPublic`, line ~177). Candidates for the panel: (1) pending-card bookings (self-clearing, rarely actionable), (2) cash to collect today/past, (3) unpaid past appointments, (4) failed payments. Spec `admin-bookings` says *admins cannot set Pending* and bookings are labelled “Confirmed” for `approved`. Recommend defining attention = “cash to collect on or before today” + “pending card awaiting payment”, and **drop “Confirm booking”** (no approval workflow exists).

**Risks**: DST/midnight recompute; `trends()` memory at scale; N+1 `with('bookingType')`; i18n of greeting/pluralisation (“4 bookings today”), RTL art mirroring; animation cost on low-end devices.

---

## 3. (c) Onboarding/setup, booking page manager, embed — `admin.js`, `admin.css`, `index.html?demo=…&open=…`

### What V8 shows / does
- **Setup panel `#alternate`** (replaces dashboard body when `firstRun()`): progress + one highlighted step + small page preview (`first-setup.png`, `setup-mobile.png`). Steps: *Add a service* → *Set your hours* → *Publish booking page* (confirm dialog) → *Payments* (**only when `payments_blocked`**; enable cash or finish Stripe incl. webhook secret). Complete = `has_service && has_availability && has_booking_page && !payments_blocked`; `payments_ready` drives Stripe status.
- Guided flow: step links open Services/Settings with `?step=service|hours|payments`; after a successful save shows `.setup-return` “← Back to setup” bar; hidden service or empty schedule leaves the step open.
- States: new owner, payments blocked, ready to publish, ready for first booking (share link / manage page / add manual booking), quiet established day (never onboarding), existing bookings + incomplete setup → narrow warning above the schedule linking to the missing step.
- **Publish**: explicit confirmation explaining WP change, disables repeat submit, keeps setup intact on failure (`save-failed.png`); on existing page reconciles `url`/`edit_url` and does not imply a duplicate.
- **Booking page manager** (`?open=page`, also via chevron next to Copy link and Settings → Booking form): page name/URL (copy/view/**Preview page**), Edit (only when an edit URL is available), embed instructions (`?open=embed`: block `solo-booking/booking-form` + `[solo-booking]` shortcode, copy buttons), editor mock (`?open=block` — representation only; production uses native editor), service summary linking to selected visitor form; clipboard failure → selectable text fallback.
- Re-check of setup after changes to services, availability, page, payment methods (query invalidation).

### What the plugin has
`SetupChecklist.tsx` (159 lines, inline styles), `setup.ts`, `useCreateBookingPage` → `POST /setup/booking_page` → `BookingPage::ensure()` (`url`,`edit_url` returned only on POST); `SetupService::status()` returns `has_service`, `has_availability`, `has_booking_page`, `booking_page_url`, `payments_ready`, `payments_blocked`. The checklist shows 4 steps incl. optional payments. Block exists (`blocks/booking-form`, `Placeholder`+“Open settings”); shortcode `[solo-booking]` (no attributes). `has_availability` = any weekday with ranges (does not consider exceptions).

### Gap
**UI gaps**: progress/highlighted-step layout, page-preview mini illustration, publish confirm dialog, first-booking/ready/quiet states, “setup incomplete” narrow warning on populated dashboard, Back-to-setup bar, booking-page manager dialog (+embed dialog), clipboard fallback, mobile layout.

**DATA/API gaps**
- **No read-only edit link**: `edit_url` is only returned by the publishing POST. Handoff requires a permission-checked `edit_url` in `GET /dashboard → setup` (`get_edit_post_link($page->ID,'raw')`, `current_user_can('edit_post', id)`; null otherwise). `BookingPage::ensure()` must not be called on load.
- `setup` should also return `booking_page_id`/`title` (for the manager) and `payments.*` flags already present; `payments_blocked` is computed in `OptionController` *and* `SetupService` (duplicate `new PaymentSettings()` — fine).
- “Existing bookings with incomplete setup”: needs `total_bookings>0` (or `has_booking`) in payload — available as `total_bookings`.
- `ensure()` “existing page” signal: return `created: bool` so UI can word the toast correctly (“Published” vs “Using your existing page”).
- Block/shortcode strings for the embed dialog are static; no API needed.

**Risks / open questions**
- Quiet day must not trigger onboarding: base `firstRun` strictly on complete dataset flags (spec `admin-dashboard` “Get started checklist” needs a MODIFIED delta).
- `BookingPage::current()` uses `get_posts(s=>'solo-booking')` search fallback → slow on large sites; acceptable but note.
- Block editor placeholder (`blocks/booking-form/index.tsx`) is bare WP components — V8 “block editor” PNG is a mock; decide whether to improve the editor preview (e.g. design thumbnail + “Open settings”). Recommend small, optional.

---

## 4. (d) Services — `services.html`, `services.js`, `catalog.js`, `services.css`

### What V8 shows / does
- Header: service-mark SVG tile, `h1 Services`, `#summary` “3 active · 1 hidden”; actions prefs, **New service**.
- Master-detail layout: left **list panel** (search `#query`, filter chips All/Active/Hidden `aria-pressed`, column labels), rows `.service-row` (coloured tile with **first grapheme of name** + stable pastel colour keyed by service id — `catalog.js` palette of 8, prefers a colour unused by that initial; renaming keeps colour), name, duration, price, **active switch** (`aria-label="Active, {name}"`), “more” menu (`#more-actions`: Edit, Duplicate, Preview as client, Hide/Delete). Right **details panel**: Active/Hidden badge, description, “Time on calendar” meter (session + buffer flex bars, legend), payment `dl` (Service price, Deposit (+percent label), Remaining balance), “Clients can't book this while it's hidden” note.
- **Editor dialog** (`service-editor.png`): name (custom validity), description, duration select (15…480), buffer select (None…60), price (currency-prefixed), deposit type (none/fixed/percent) → deposit amount field (label switches `Deposit (%)`/`Deposit (USD)`; max = price for fixed), Active checkbox, live estimate “1h 30m on your calendar · $50 deposit”. New services default 60 min / active; **Duplicate** copies editable fields with “(copy)” suffix, **inactive** draft, no id/bookings count.
- **Delete rules**: service with bookings → can only be **hidden** (server archives); with none → delete after confirm (`ConfirmDialog` copy differs). “Preview as client” dialog renders active services as visitors see them (`services-topbar.png`, `client-preview.png`).
- Empty states: “No services yet / New service” vs “No matching services / Clear filters”. After saving, if the new row is filtered out, filters reset. Selection by id, scroll-into-view on ≤1000px.
- Motion: row hover, meter fill (`fill-meter`), selection transition.

### What the plugin has
`features/booking-types/index.tsx` (146) + `BookingTypeCard.tsx` (188) + `BookingTypeModal.tsx` (326): card grid with colour top-border, toggle, Edit/Delete; modal with name/description/price/duration/deposit/buffer/active. Hooks: `useSaveBookingType`, `useToggleBookingType`, `useDeleteBookingType`. Delete → server archives when bookings exist (`BookingTypeService::delete`, toast “Service archived…”).

### Gap
**UI gaps**: master-detail layout, search + filter chips, tile glyph/colour system, details panel with time meter and payment breakdown, “more” menu (Duplicate, Preview as client, Hide vs Delete), editor refinements (live estimate, deposit label/validation messages, selects instead of free number inputs?), client-preview dialog, empty/no-match states, mobile (≤1000 stacks, details below list).

**DATA/API gaps — `BookingTypeController::index` / `BookingType`**
- `bookings_count` (or `has_bookings`) per type: `types/api.ts` declares `bookings_count?` but **no PHP supplies it** (grep confirms). Needed to show Hide vs Delete and to disable “delete”. Add `BookingType::withBookingsCount()` scope (single `LEFT JOIN … GROUP BY`/subselect; no N+1).
- Filters/search/ordering before pagination: `index` is `BookingType::query()->paginate($page)` (unordered, 10/page; UI loops pages via `useAllBookingTypes`). Add `status=active|hidden`, `search`, `per_page`, stable `order` (V8 lists newest-first: `services.unshift`), and `totals: {active, hidden, all}`.
- Duplicate: client-side compose of `POST booking_types` (no endpoint needed) but must send `active:false`.
- Stable colour: derive client-side from id (no storage); the “prefer unused colour by initial” rule needs the full list — acceptable client-side since V8 only needs deterministic mapping (document final algorithm).
- Archive semantics (`active=0` + bookings) vs V8 “Hidden”: same field; V8 never distinguishes archived vs hidden — verify no soft-delete flag exists (none: `deleted` not in schema).
- Client preview: reuse `GET /all_booking_types` (public, rate-limited middleware) — admin must not use public endpoints (spec `admin-bookings` “Admin does not use public endpoints”) → use admin list filtered `status=active`.

**Risks**: price/deposit validation parity (spec `booking-types`: integer cents, Stripe 50-minor-unit minimum, bounded inputs) must be preserved in the new editor; `MIN_CARD_CHARGE` warning copy; duplicate of a service whose name would exceed max length.

---

## 5. (e) Bookings (+ drawer/dialog, new booking, week timeline) — `bookings.html`, `bookings.js`, `booking-editor.js`, `schedule.js`, `bookings.css`

### What V8 shows / does
- Header: date stamp, `h1 Bookings`, summary “10 upcoming · 4 today”, actions prefs, **Export CSV** (disabled when 0 results), **New booking**.
- **List panel** (`.manifest`): view tabs **Upcoming / Pending (counter) / Past / All**, search, filter popover (Service, Status, Date) + removable **chips** (`#applied`) + funnel icon `.filtered` indicator, date-grouped headings (Today/Tomorrow/Yesterday/weekday + short date; year when ≠ current), rows (time+minutes, avatar, name, service, status badge, price/“Free”, chevron), pager (“1–6 of 10 bookings”, `1 / 2`), 6 per page. Sort: upcoming = chronological, past = reverse, all = upcoming first then past reverse. Empty variants: “No bookings on Dec 17” / “Closed on …” (day not open) / “All caught up” / “No matching bookings” with contextual actions (Back to upcoming, Clear filters, New booking when day bookable).
- **Week panel** (right): coastal header “This week · 12 bookings · 9h 45m”, week range with date-jump (`Jump to date` modal), prev/Today/next, a **7-row timeline**: per-day rail with booking blocks (confirmed green / pending orange) and **hatched buffer blocks**, axis labels derived from working hours & bookings, count per day, closed days hatched, today highlighted, day click filters the list (`applyDay`), hover tooltip (`#detail-tip`, keyboard accessible) and block hover highlights row (`highlightVisit`), legend Booked/Pending/Buffer.
- **Booking dialog** (`booking-details.png`): identity (avatar, name, email, phone, badge), ticket (service, date · start–end), dl (service price, payment amount + state, method, remaining balance), notes block, links Cancel / Delete (Delete hidden when payment completed), actions **Edit booking**, **Mark as paid** (pending cash only), **Confirm booking** (pending), confirmations (`Cancel booking?`, `Delete booking?`), cash confirm dialog (`cash-payment.png`).
- **New/Edit booking dialog** (`new-booking.png`, `booking-conflict.png`): service select, client fields (name/email/phone/notes), date + **available time chips** (15-minute grid in concept; server slots in plugin) honouring buffers/notice/exceptions, payment status (unpaid/paid), notify customer; service locked after payment; slot conflict banner “time was just taken” keeps form, refreshes slots.
- States: loading, empty (`empty-bookings.png`), retry.

### What the plugin has
`features/bookings/index.tsx` (275): status tabs (All/Approved/Pending/…) with counts (`Booking::countsByStatus`), search, table → mobile cards, `Pagination`, Export CSV, New Booking; `BookingDrawer.tsx` (352, right drawer: edit, cancel, delete, mark paid), `NewBookingDrawer.tsx` (278), `SlotPicker`, `PaymentStatusPill`. API: `GET bookings?status&search&page`, `GET bookings/export?status&search`, `GET admin/slots?booking_type_id&month`, `POST/PUT/DELETE bookings`, `PATCH bookings/{id}/cancel`, `POST bookings/{id}/mark_paid`.

### Gap
**UI gaps**: tab model (Upcoming/Pending/Past/All instead of status tabs), filter popover + chips, date-group headings, 6/page, empty variants, week timeline panel (new component with ARIA, tooltips, jump-to-date), centred booking dialog + editor dialog + confirm dialogs, avatar/tile styles, summary line, mobile layout (≤1000 stack, ≤760/395 compaction), slot-conflict recovery UX, keyboard behaviour (Esc/focus return).

**DATA/API gaps**
| Endpoint / code | Missing |
|---|---|
| `GET bookings` → `Booking::filtered($status,$search)` | `view=upcoming\|pending\|past\|all` (relative to *now UTC*, `HOLDING_SLOT` semantics: upcoming = holds slot & `start_utc>=now`), `booking_type_id`, `date` (business-local day) and/or `from`/`to`, `sort`/`order` (view-dependent default ordering **applied before pagination**; “all” = upcoming first then past desc needs a computed ORDER BY), `per_page` (controller hard-codes `paginate($page)` → limit 10; V8 uses 6), totals for each view/tab for the *full* dataset (`counts`), service name + `buffer_minutes` + `duration` embedded (list does not `with('bookingType')`; UI resolves names via `useBookingTypeName` which paginates *all* services — O(pages) requests). |
| `GET bookings/export` | Same filter set as list (`BookingExport::csv($status,$search)` only status/search); keep CSV injection protection (`Support\Csv`) and “every matching record”. |
| Week timeline | New `GET bookings/week?start=YYYY-MM-DD` (or `from`/`to` on `GET bookings` with `fields=timeline`, no pagination): all holding-slot bookings in the range with `start_local,end_local,status,duration,buffer`, plus per-day working windows (derive from `availability` option + `schedule_exceptions`; reuse `SlotGenerator`/`ScheduleException`) and “open day” flag (for “Closed” vs “No bookings”). Independent of list page. |
| Booking JSON | add `booking_type` name, `service_color`? (client derives), `payment {id,method,status,amount}` already via `with('payment')`; `remaining balance = amount − payment.amount` derivable; `paid_amount` present. |
| Confirm booking | **No endpoint**; `PUT bookings/{id}` requires full slot payload (`StoreBookingRequest`). If kept, add `PATCH bookings/{id}/confirm` (pending → approved, idempotent, notification). Contradicts spec “Admin cannot set Pending”/pending semantics — product decision (see §2). |
| Slot availability for dialog | `GET admin/slots?booking_type_id&month=YYYY-MM` exists (month granularity, flush on option save) — OK for chips; ensure includes global `buffer_after` (spec). Edit mode must exclude the booking being edited (check `BookingController::admin_slots` — no `exclude_id` param → **gap**: editing a booking can't pick its own current slot). |
| Delete rule | `BookingService::delete` blocks when payment completed (matches V8). |
| Timezone/DST | local list grouping by `start_local`; “Today/Tomorrow” by business-local date from server `today`. |

**Risks**: “all” ordering + pagination + totals performance (index on `start_utc`, `status` exist; add composite `(status,start_utc)` if EXPLAIN shows filesort); week view with large volumes (cap 7 days → fine); concurrent edit conflict handling must go through `withSlotGuard()`; concept's 15-min grid ≠ plugin slot interval — plugin slots rule.

---

## 6. (f) Clients — `clients.html`, `clients.js`, `clients.css`

### What V8 shows / does
- Directory + profile master-detail. Filters `All / Returning / No next booking` (`data-filter`, `aria-pressed`) with counts, search (name/email/phone), **sortable columns** (`data-sort`: next [default asc, nulls last], last, name, count, paid; direction toggles), 7 per page, pager, **Export CSV** of everyone matching filter+search across pages.
- Row: avatar, name/email, next booking, last booking, bookings count, total paid.
- **Profile panel**: portrait, name, “Client since Mar 2026 / First booking on …”, copy buttons for email/phone (clipboard + fallback), “Bookings (n)” with 3 most recent (upcoming first, then reverse chronological) → booking dialog, **View all history** dialog (`client-history.png`) with total paid, **Book again** (`client-rebooking.png`): opens new-booking dialog pre-filled with contact and last (or next) active service; date/time left open; **notes never copied**. **New booking** for first-timers. Empty: “No clients yet / No matching clients / Clear filters”.
- Definitions: group by case-insensitive email; contact = newest record; expired bookings omitted; last/next only from slot-holding bookings; **Returning = ≥ 2 confirmed (approved) bookings**; “No next booking” = no future confirmed/pending booking; paid = actual payments (not prices).

### What the plugin has
`features/clients/index.tsx` (215) + `ClientDrawer.tsx` (115); `GET clients?page&search` (`ClientService::list` → `Booking::clientAggregates`: grouped by `LOWER(email)`, ordered `activity_utc DESC`, 10/page; fields name, phone, email, bookings_count, total_paid, last_booking, next_booking) and `GET clients/bookings?email` (`Booking::forClient`). Raw SQL in the model (single-purpose).

### Gap
**UI gaps**: filter chips w/ counts, sortable headers (a11y `aria-sort`), profile panel, history dialog, copy buttons, Book-again wiring into new-booking dialog (props: `name,email,phone,booking_type_id`), CSV action, responsive (≤1250 / 1155 / 1110 / 850 / 630 / 375 grid reductions).

**DATA/API gaps — `ClientService`, `Booking::clientAggregates`, `ClientController`**
- Params missing: `filter=returning|unbooked`, `sort=next|last|name|count|paid` + `direction`, `per_page` (hard-coded `PER_PAGE=10`; V8 = 7). Sorting must happen in SQL **before** `LIMIT` — current ORDER BY is fixed; nulls-last for `next`/`last` needs `ORDER BY (col IS NULL), col`.
- Aggregates missing: `first_booking` (min start, for “Client since”), `returning` boolean (`SUM(status='approved')>=2`), `last/next service id` (to preselect service on Book again: need the booking type of the last-or-next slot-holding booking), `has_next`. `last_booking`/`next_booking` currently return `start_local` strings (fine).
- “Paid” = `SUM(paid_amount)` OK (spec: actual receipts). Verify partial refunds are reflected in `paid_amount` (`StripeWebhookHandler` refund path).
- Totals: `total` returned; add per-filter counts `{all, returning, unbooked}` in one query.
- Export: **no endpoint** (concept exports all matching). Add `GET clients/export?search&filter&sort` reusing the same scope + `Support\Csv` (formula-injection safe).
- `GET clients/bookings?email` is exact `where email = ?` → MySQL default collation is case-insensitive, ok; no pagination (history could be large → add limit/cap or paginate).
- Privacy: admin-only (spec) — keep `AuthMiddleware`; CSV is PII → capability check.

**Risks**: grouping query cost (one `GROUP BY LOWER(email)` w/o index on lower(email); `email` has no index → full scan; add functional/prefix index or normalised `email_key` column via migration — decide); “newest record contact details” join on `MAX(id)`.

---

## 7. (g) Payments — `payments.html`, `payments.js`, `payments.css`

### What V8 shows / does
- Header + actions (prefs, **Export CSV**). **Period selector** (default last 30 days incl. today; presets + custom range), summary strip: `#received-total` (+count), **bar chart** of receipts by day/bucket (≤16 bars, “Daily totals”/“n-day totals”, click bar = bucket filter, axis labels), **methods** list (Card/Stripe vs Cash totals; click = method filter), **Cash to collect** card (sum + 2 rows + “View all n cash payments” → mark-as-paid flow) or “No cash to collect for this period”.
- List: status tabs (all/completed/pending/refunded/failed/closed — `stateOf`), search (name, email, service, method, record number, transaction/reference), sortable columns (client, date, method, status, amount), 7 per page, rows (avatar+name+service, date “Today/Yesterday/Dec 12”, method icon+name, status badge, amount + “Deposit” sub-label), pager, empty states.
- **Payment dialog** (`payment-details.png`): title by state (received/refunded/awaiting/closed/failed), amount, date·time, identity, dl: Service, Appointment, Service price, **Payment type (Deposit/Full)**, Method (“Card via Stripe”/“Cash”), Remaining balance (deposit paid), Refunded, Originally recorded; reference with copy (`Transaction ID` for Stripe, `Payment reference` for cash); **View booking**; **Mark as paid** only for eligible pending cash on a live booking (`cash-payment.png` confirm). No charge/refund controls.
- Time basis: business-local dates; **time of receipt** for paid rows, **creation time** for pending; appointment date separate. Amounts = completed − partial refunds, excluding fully refunded/failed (same basis as dashboard).

### What the plugin has
`features/payments/index.tsx` (132) simple table + `Pagination`; `GET payments?page` → `Payment::query()->paginate($page)` (**no filter, no sort, no joins**; unordered). `types/api.ts` `Payment{id,amount,method,transaction_id,status,created_at}`. Spec `admin-settings-api`: *payments are read-only* (still true — mark-paid lives on bookings).

### Gap
**UI gaps**: summary panels, chart (+ bucket interaction), methods/cash widgets, tabs, sortable table, payment dialog, period picker, CSV, responsive (≤1250 / 1140 / 1100 / 1000 / 760 / 700 / 530 / 375).

**DATA/API gaps — `PaymentController`, `Payment`**
- **No payment→booking relation.** `Payment` has only `amount,method,transaction_id,status,data(json)`; the link is `Booking.payment_id`. Add `Payment::booking()` (`hasOne` on `payment_id`) and a `Payment::forAdmin()` scope joining `sb_bookings` + `sb_booking_types` to return: booking id, client name/email, service name, appointment `start_local`, service price (`bookings.amount`), `paid_amount`, deposit flag (`payments.amount < bookings.amount`), remaining, booking status (for mark-paid eligibility: pending cash payment & non-terminal booking — mirror `BookingService::markPaid` rules, return `can_mark_paid`).
- Params: `from`,`to` (business-local dates; time basis = `data.paid_at` for completed, `created_at` for pending — **`paid_at` lives inside JSON** → filter via `JSON_UNQUOTE(JSON_EXTRACT(data,'$.paid_at'))` or backfill/derive a real column; consider a generated column + index), `status` (UI states ≠ DB enum: completed/pending/refunded/**rejected→failed**, “closed” = payment attached to cancelled/expired booking — define mapping server-side), `method`, `search` (client/email/service/method/transaction id/ref), `sort`+`direction`, `per_page`.
- Aggregates over the **whole period, not the page**: `summary {received_cents, received_count, by_method{stripe,cash}, buckets[{start,end,amount}], cash_to_collect{total,count,items[2]}}` with net-of-partial-refund logic reused from `DashboardService` (extract `Support\Receipts`/`PaymentQuery` so dashboard & payments share one implementation — spec requirement “Revenue nets out partial refunds”).
- Refund fields: `data.amount_refunded`, `paid_at` exist in JSON (webhook handler). Surface typed `refunded_amount`, `paid_at`.
- “Payment reference” for cash: no stored reference (concept shows fake `#nnnn`): return `reference = transaction_id ?? 'P-'.id` and say so.
- Export: `GET payments/export` (filters same as list; every matching row; CSV-safe). Not present.
- Multiple payments per booking: schema allows retries? `createFromPublic` creates one payment per booking attempt; list returns each payment with its own id (handoff says keep real IDs).
- Money: all integer cents; currency from `BusinessProfile::currency()`.

**Risks**: JSON-column filtering performance; time zone bucketing of days (`business_tz` may change over time → bucket in PHP from UTC fetch, not SQL `CONVERT_TZ` without tz tables); definition drift between dashboard and payments totals.

---

## 8. (h) Settings — `settings.html`, `settings.js` (45 KB), `preferences.js`, `settings.css`

### What V8 shows / does
- Header with icon tile, `Manage your business and booking preferences.`, prefs switcher, **Client preview** button.
- Left nav card: search box (`/` focuses; results popup with arrow/Enter; searching “Saturday” jumps to that weekday's hours), groups **Business** (Business profile, Payments), **Bookings** (Availability, Booking rules, Booking form), **Communication** (Notifications, Email templates); orange dot on edited sections; on small screens the nav collapses to the current section with a toggle list.
- Content: per-section hero (title + intro + coastal art), card sections with icon headings; footer “All changes saved”/unsaved status + **Save changes** (Ctrl/Cmd+S), **Discard** (confirm), one draft across all sections, leave-page warning (`beforeunload`).
- Sections:
  1. **Business profile**: name, business name, short bio, contact email (`admin_email`), timezone select (curated + all).
  2. **Payments**: currency, accept cash, Card payments — **Set up Stripe** dialog (publishable key, secret key, webhook signing secret; write-only; “Connected / Not connected”; `payment-setup.png`), blocked-payments warning.
  3. **Availability**: weekly hours per day (split intervals, copy to other days), **Time off & custom hours** (dated exceptions: closed/custom, all-day or time range, title; add/delete), preview of next seven days / of changed dates (`settings-time-off.png`).
  4. **Booking rules**: minimum notice, max advance, default buffer, allow customer cancellation + cancellation deadline (“Midnight”, “Any time before…”, hours).
  5. **Booking form**: **form design** selector (Coast/Bloom/Tempo cards with “Try this design”), success message (+ preview), redirect URL (same-site validation + preview), service cards, booking-page shortcut.
  6. **Notifications**: reply-to email, email client on booking, reminder timing (off/hours), cancellation notice.
  7. **Email templates**: 4 kinds (confirmation, reminder, reschedule, cancellation) subject/message with variable-insert chips at cursor, **Preview email** (`settings-email-preview.png`), Reset to default (server defaults).
- **Client preview** (`settings-client-preview.png`): live render of the visitor form (current draft) for the selected section (services, profile intro, form design).
- Setup return (`?step=hours|payments`), URL hash per section (`#availability/time-off`) with review links, error banner on failed save (`save-failed.png`) preserving edits; partial success (options saved, exceptions failed) handled without replaying successful creates.

### What the plugin has
`features/settings/index.tsx` (181): 5 tabs via `?tab=` (Profile, Availability, Payments, Notifications, Booking Form), each panel its own local draft + **per-panel Save** (`useSaveSettings` → `POST options`, toast “Saved”); `ScheduleExceptions.tsx` (242), `WorkingDaysInput.tsx` (169), `EmailContentSection.tsx` (100, inside Notifications), `PaymentsPanel` (214, inline Stripe key inputs with “Saved — enter a new secret to replace”). `GET options` returns options array + `has_stripe_secret`, `has_stripe_webhook_secret`, `payments_blocked`, `email_defaults`.

### Gap
**UI gaps**: global draft store (one source of truth across sections) + dirty/“saved” status, Save/Discard/Ctrl+S, leave warning, search index & results popup, nav groups/dots/collapse, section hero/art, **7th/6th section split** (Booking rules separated from Availability; Email templates separated from Notifications; Booking form gains design selector + messages + redirect), Stripe setup dialog (currently inline fields), variable chips + email preview, client preview, “all changes saved” footer, deep links (`#availability/time-off`) mapped onto the existing `?tab=` routing (or hash sub-routes).

**DATA/API gaps**
- **`form_design`** option: not in `OptionService::ALLOWED`; add (validated `coast|bloom|tempo`, fallback `coast`), expose in shortcode/block localisation (`classes/Shortcodes/BookingForm.php`) — also needed for “Try this design”/preview override.
- Options present server-side but **not in V8 UI**: `buffer_before`, `timezone_mode` (business/customer; used by frontend `timezone.ts`, `ManageBooking`). V8 has a visitor time-zone picker instead — decide: keep option (default `business`, expose in Booking form?) or retire. Open question.
- V8 concept uses `buffer_after` only → matches plugin `buffer_after`; `buffer_before` should stay hidden/legacy.
- Partial-save semantics: options (`POST options`) and exceptions (`POST/DELETE schedule_exceptions`) are separate requests — already true; UI must reconcile (no server change). `POST options` has no per-key errors (single `ValidationException` for `redirect_url`) → consider returning field-keyed errors for “preserve failed fields”.
- Template defaults: `email_defaults` provided (OK). Preview rendering: V8 renders client-side with sample vars; plugin has `EmailTemplates::replace`/variables — to avoid drift offer `POST options/email_preview` (server-rendered with sample booking) or ship variable list in `email_defaults` meta. Recommend returning `email_variables` (names + sample values).
- Stripe: keep write-only secrets (`SECRETS` redaction OK); the Stripe dialog should call same `POST options`; connection state from `has_stripe_secret`/`has_stripe_webhook_secret` + `payments_ready`; no new endpoint. Webhook URL/instructions: expose `stripe_webhook_url` (`rest_url('solo-booking/v1/stripe/webhook')`) in `GET options` for the dialog.
- Timezone list/search: client-side `Intl.supportedValuesOf('timeZone')` (check browser support) or server `timezone_identifiers_list()`.
- Settings search index: purely client; keep keywords in typed registry (`features/settings/registry.ts`) and i18n them.

**Risks**: one global draft vs the existing spec expectations (per-tab save, “Time zone select shows stored value”, “Calendar follows site week start”, “Owner warned when paid services cannot take payment”) — carry over; e2e specs `admin-settings-payments`, `admin-email-content` need rewriting.

---

## 9. (i) Customer booking form — `visitor.js` (33 KB), `visitor.css` (26 KB), `visitor-fonts.css`, `frontend.html`, `booking.html`

### What V8 shows / does
- **Three designs, one flow** (`style=coast|bloom|tempo`; `owner.form_design`, default coast):
  - **Coast**: two-column card (≤935px container → banner + summary): left brand/intro (“Book with {FirstName}”, bio, `coast.png` art), right 3-step stepper (Service → Date & time → Your details) with service cards (decorative SVG mark cycling by service id, description, duration · price/“Free”).
  - **Bloom**: centred warm service menu (“Book a session · With {name}”), pastel tiles, botanical marks, becomes single list in narrow containers.
  - **Tempo**: opens on first active service with a **week strip** of dates; “Change” → full service menu; name/price/duration stay visible.
- Shared flow: services (auto-select when single) → date/time (month grid *and* week strip / next-day suggestions share slot records; **time-zone picker** with offsets, “Studio”/“Your time” labels; times grouped by converted local date; confirm both times when days differ) → details (name, phone, email, notes; labels, `autocomplete`, inline validation, focus first invalid) → payment method (skipped when nothing due; cash vs card; deposit vs remaining balance wording) → card checkout (Stripe; declined state) → confirmation (success message, **Add to calendar .ics** from UTC instants, redirect if configured) → **manage/cancel** (token link).
- States (`frontend.html?scene=`): time, details, card, success, manage, single, free, unavailable (no times), conflict (slot taken → refresh availability, keep draft), declined, blocked (no payment method), empty (no services), error (retry), loading.
- **Isolation**: closed shadow root; `.container{all:initial; container:solo/inline-size; direction:ltr; …}`; px units; `@container solo` queries; **fonts `SoloInter`/`SoloCardo` registered outside the shadow root** (`visitor-fonts.css`, `assets/fonts/{Inter,Cardo}.woff2` + licenses; 327 KB + 146 KB); `showcase.css` “theme test” = review-only.
- Container-query breakpoints: max 935 / 810 / 630 / 480 / 340, min 811; plus `(hover:hover)`, `(max-height:820px)`, reduced-motion (see §10). Step transitions (`transition()` helper) with focus/scroll management; mobile: scroll active step into view.

### What the plugin has
`frontend.tsx` mounts a **closed** shadow root (`open` in dev), injects `<link href=build/frontend.css>` *inside* the shadow root (after content render → possible FOUC), wrapper `mx-auto w-full max-w-lg rounded-xl border bg-white p-4 …` (≈512px); `BookingForm.tsx` (410) single-page form: service `<select>`, `SchedulePicker` (react-day-picker + time chips), fields, `PaymentMethods`, `StripeCheckout`, `ConfirmationScreen`, `ManageBooking` (`?manage` token), `lib/{api,payments,timezone,manage,locale}`. `timezone_mode` (business|customer) logic exists. Config via `wp_localize_script('soloBooking')`: plugin_url, rest_url, stripe_key, redirect_url, nonce, business_tz, timezone_mode, currency, start_of_week, business_name, business_email, success_message, accept_cash/accept_card.

### Gap (verified by experiments)
- **Theme/`html` leakage**: with `html{font-size:10px}` + `#solo-booking{letter-spacing:.2em; text-transform:uppercase; text-align:center; line-height:2.4; color:#c00; font-family:Georgia}` the form renders uppercase/tracked/centred/narrow (`current-customer-form-hostile-theme.png` vs `current-customer-form.png`). Causes: (1) inherited properties cross shadow boundary (`:host` only sets `font-family`/`color`), (2) Tailwind utilities are **rem**, (3) no `all:initial` boundary. V8's `.container{all:initial}` + px design fixes it; requirement “never affected by theme” ⇒ adopt it and add a Playwright theme-hostility test (V8 `showcase.css` has the hostile styles to reuse).
- Fonts: none bundled/registered; inside shadow root `@font-face` is ignored, so fonts must be loaded in the light DOM (enqueue small stylesheet when shortcode/block renders — footer print is fine) with prefixed family names (`SoloInter`) to avoid clashing.
- CSS delivery: `<link>` in shadow root is render-blocking per-shadow and loaded late; prefer `adoptedStyleSheets` (fallback `<style>`/`<link>` before content) → removes FOUC.
- Container: fixed `max-w-lg` → fluid (`max-width:950px` for coast, narrower for others) with `container-type:inline-size` for responsive behaviour; “full page / article column / phone” widths.
- UI: 3 designs, stepper, service cards (descriptions are already in `ServiceOption.description`), week strip, tz picker, deposit/remaining copy, `.ics`, success/manage restyle, all scene states, focus/scroll management, `prefers-reduced-motion`.
- Wrong abstraction risk: **one flow, three skins** — flow/state in hooks (`useBookingFlow`), skin = presentational components + CSS (`designs/coast|bloom|tempo`); never fork validation/availability/checkout.

**DATA/API gaps**
- Frontend config lacks: `form_design`, owner `name` (first name “Book with Maya”), `bio`, owner avatar/identity (V8: “prefer real owner identity where the plugin supplies one”; initial = no avatar → use Coast art/brand mark), `min_notice/max_advance` (server enforces; client only for messaging), `business_timezone` already `business_tz`, `date_format/time_format` (client uses Intl via `locale.ts`), `currency` ✓, `accept_cash/accept_card` ✓, `site locale` (`document.documentElement.lang`).
- `/all_booking_types` (public) returns `BookingType::offered()->all()` — includes everything in fillable (price, duration, buffer, deposit…) ✓; **no ordering guarantee**, **no icon/colour** (derive from id). OK.
- Slots: `GET bookings/slots?type&month&year` returns `{ 'Y-m-d': ['HH:mm',…] }` business-local + `business_tz` + `timezone_mode`. Week strip/next-day suggestions can reuse (month payload) ✓. Slots across month boundaries for week strip need two months fetch (hook already per-month). Time-zone grouping uses `frontend/lib/timezone.ts` ✓.
- Conflict handling: `ValidationException`/409 for taken slot exists (spec “A taken slot is recovered from”) ✓ — verify draft preservation in new components.
- Calendar export: `.ics` currently only server-side (`Support\Ics`, used for manage link/email?). V8 generates client-side from UTC instants; either reuse client generator or expose `GET manage/{token}/ics`. Prefer client-side for post-booking (no token yet at success?) — check `book` response (`booking_id`, `client_secret` only; **no start/end UTC, no manage token**) → add `start_utc,end_utc` (or compute from chosen slot + duration — handoff says slot end derives from duration, never client; compute client-side from `timezone.ts`, ok).
- Redirect-after-booking validation duplicated in shortcode and `OptionService` — fine.

**Risks / open questions**
- RTL: V8 forces `direction:ltr`; plugin ships `-rtl.css` and spec “Text, dates and money follow the site locale”. Recommend `direction` inherited from `document.dir` and logical properties; V8 PNGs are LTR only.
- Bundle size: `assets/coast.png` is **1.97 MB** (must be recompressed/WebP/AVIF + responsive sizes) + 2 fonts ≈ 470 KB; lazy-load art; `font-display:swap` ✓.
- Stripe Elements iframe inside closed shadow root already works (current `StripeCheckout.tsx`); keep.
- Accessibility parity: existing spec “The form is accessible” (labels, `aria-live`, focus) must be re-verified per design.
- Existing e2e `customer-books-cash`, `customer-mobile`, `customer-manage-cancel` and `tests/e2e/support/booking-form.ts` selectors will break.

---

## 10. (j) WordPress integrations — block, shortcode, Stripe setup

| Item | V8 | Plugin today | Gap |
|---|---|---|---|
| Block `solo-booking/booking-form` | Registered block, native editor; V8 “block editor” PNG is a mock | `blocks/booking-form/index.tsx` (28 lines, `Placeholder` + “Open settings”), dynamic render via `RegisterBlocks::render → BookingForm::callback` | Optional: better editor preview (selected design name, link to Settings → Booking form). Block attributes none; keep none. |
| Shortcode `[solo-booking]` | Shown in embed dialog | Works; `BookingPage::recordIfMissing` side effect on singular render | Pass `form_design`; optional `design=` attribute (V8 comparison override) — only if needed; **never** show design selector to visitors. |
| Booking page | Manager dialog, preview page link | `BookingPage` service | `edit_url` read response (see §3); “Preview page” = `booking_page_url`. |
| Stripe setup | Dialog (publishable, secret, webhook secret) + connected badge, blocked warning, optional unless deposit>0 and no cash | Inline fields in `PaymentsPanel`; `PaymentSettings::acceptsCard` requires all three keys; `blocksPaidServices()` | Dialog UI; expose webhook URL; ensure `request_credential`-style write-only semantics retained (already). |
| Setup status | See §3 | ✓ | `edit_url`. |
| Admin menu | Native WP | `Menus/*` submenus use `solo-booking#/…` slugs | Sync active state with hash; keep capability checks (`capability()`). |
| Uninstall | n/a | `uninstall.php` drops tables, options, transients | New options (`form_design`), user-meta layout prefs (if chosen), any new transients/tables **must** be added to `uninstall.php` (CLAUDE.md rule; `UninstallTest`). |
| i18n/POT | — | `bin/make-pot.sh`, `languages/` | All new strings with `'solo-booking'`; `_n()` plurals; regenerate POT in release change. |

---

## 11. Cross-cutting

### 11.1 CSS scoping & leakage (current admin)
- **Dead rules**: `body.sb-app #adminmenuwrap{display:none}` etc. (`input.css` L73-L103) never apply — `sb-app` is not added anywhere (`grep sb-app` → only the CSS; computed `document.body.className` has no `sb-app`). They also contradict V8 (sidebar must stay). **Delete.**
- **Tailwind import is global**: `@import "tailwindcss"` emits layers `properties, theme, base, components, utilities` into `build/index.css` (52 KB). `@layer base` = full **preflight** (`*{margin:0;padding:0;border:0 solid}`, `html{line-height:1.5; font-family}`, `h1-h6{font-size:inherit}`, `ol,ul{list-style:none}`, `img,svg{display:block}`, `button{background:transparent}`, `a{color:inherit}` …). Because layered CSS has *lower* priority than WP's un-layered admin CSS, most WP chrome is protected, but: (1) anything WP styles weakly (admin-bar svgs, `html` line-height, notices’ `ul/ol/h2` inside `#wpbody-content`, third-party admin notices/plugins' widgets rendered on this page) inherits the reset; (2) conversely our **utilities lose to any WP un-layered selector** — the root cause of `#solo-booking .sb-input` ID-specificity hacks and `!important` rules (`.sb-drawer{width:100%!important}`, `.sb-upcoming-row{…!important}`).
- **Global unscoped rules** in `input.css`: `::-webkit-scrollbar{5px}` (changes the *whole WP admin page* scrollbar), `input[type="range"]`, `@utility container` (global `.container`), `:root{--sb-*}` + Tailwind theme vars (`--color-*`, `--font-sans`, `--breakpoint-2xl:1400px` overriding nothing in WP but polluting), keyframes generic names (`accordion-*` — only `sb-*` are prefixed).
- **Sizing leaks the other way**: root font-size 13px inherited from WP → Tailwind rem utilities are rem-of-`html` (16px) while body text is 13px; V8 wants 14px Inter explicitly set on root.
- **Root min-height**: `#solo-booking{min-height:100vh}` inside `#wpcontent` → permanent vertical scroll (admin bar 32px). Use `min-height: calc(100vh - 32px - …)` or just content height.
- **Inline-style debt**: 303 `style={{}}` in 39 files (e.g. `PageHeader`, `SetupChecklist`) block theming/responsive CSS/dark tokens; V8 needs a token-driven component CSS layer.
- **Recommendation**: scope everything under `.sbk` (or `#solo-booking`) root: `@import "tailwindcss/theme" layer(theme); @import "tailwindcss/utilities" layer(utilities);` + a *scoped* reset (`#solo-booking :where(*,*::before,*::after){box-sizing:border-box}` etc.), tokens on `#solo-booking` not `:root`, remove global scrollbar rule, wrap WP-notice handling, keep `!important`-free by using `@layer` ordering with `#solo-booking` specificity bump only where WP rules win. Admin design system CSS in `ui/src/design-system/` imported by admin entry only; visitor design system compiled separately (`all:initial`, px) — **do not share Tailwind preflight between the two** (admin must not pull the visitor CSS and vice versa; today both entries import `../input.css`, so `frontend.css` is 52 KB of unused admin-only utilities/preflight inside the shadow root).

### 11.2 Font bundling
| Font | Used by | Source in concept | Action |
|---|---|---|---|
| Inter (variable, 100-900) | admin body, visitor | admin: `wp-content/themes/twentytwentyfour/…/Inter-VariableFont_slnt,wght.woff2`; visitor: `assets/fonts/Inter.woff2` (327 KB, license included) | Bundle `Inter.woff2` once; admin family name `SoloInter`… |
| Literata Medium 500 | admin headings (“Good morning, Maya”, section titles, “This week”) | `twentytwentyfive/…/Literata72pt-Medium.woff2` (**not in repo, not in concept assets**) | **Missing asset**: obtain OFL Literata (72pt Medium, subset latin) + license, or choose fallback (`Cardo`, already bundled for visitor — visitor uses **Cardo** for display headings, “Book with Maya”). Decision: use Cardo for both (smaller) or add Literata. |
| Cardo | visitor display headings | `assets/fonts/Cardo.woff2` (146 KB) | Bundle with license; prefixed `SoloCardo`. |
- Webpack (`@wordpress/scripts`) can emit woff2 as `asset/resource`; admin: `@font-face` in admin CSS (light DOM OK); visitor: separate `visitor-fonts.css` enqueued in light DOM (shadow roots ignore `@font-face`). Add `font-display:swap`, `unicode-range`/latin subset for size, GPL-compatible OFL licences in `build/`/`assets/fonts/` + `readme.txt` credits (Plugin Check / release zip rules in `bin/build-release.sh` must include them).

### 11.3 Reduced motion
- Plugin: **no** `prefers-reduced-motion` anywhere (`grep` of `input.css` = 0); `sb-*` keyframes always run; Radix/vaul animations always run.
- V8: three sources — OS (`@media (prefers-reduced-motion: reduce)` in `style.css` ×2, `motion.css`, `visitor.css`), the **Reduce motion** toggle (`#reduce-motion`, `motion.js: calm()`), and `no-preference` gates (`style.css:1670`, `admin.css:709`, per-page `@media (prefers-reduced-motion: no-preference)`). Countdown must stay readable without animation; JS animations (`move()`, `animateDay`, tour sailing, confetti) must check `calm()`.
- Implement as `data-motion="calm"` on root + CSS custom property `--sb-motion: 0/1`, a single `useReducedMotion()` hook (matchMedia + pref).

### 11.4 i18n
- Admin uses `@wordpress/i18n` (`__`, `sprintf`) consistently (79+ call sites in frontend alone); V8 concept strings are hard-coded English with ad-hoc plurals (`' booking' + (n===1?'':'s')`), `toLocaleDateString('en-US')`, USD formatting. Port must use `_n()`, `sprintf` with translator comments, `Intl` with `document.documentElement.lang`/WP locale (`lib/format.ts`, `frontend/lib/locale.ts` exist), `start_of_week` option, currency from options, `Intl.RelativeTimeFormat` for “in 15 min”/Today/Tomorrow.
- New strings: PHP side (e.g. attention labels, CSV headers) with text domain `solo-booking`; regenerate POT; long translated labels at all breakpoints (handoff verification list).
- RTL: concept uses physical `left/right`, `translateX`, `border-left` etc.; build emits `*-rtl.css`; adopt logical properties and mirror directional icons/art; visitor `direction:ltr` forced in concept (see §9).

### 11.5 Accessibility
- Carry from V8: visible `:focus-visible` rings on all buttons; labelled icon buttons (`aria-label`, `title`); tooltips reachable by keyboard (`#detail-tip`); `aria-pressed` filter chips/tabs, `aria-expanded/controls` on popovers/menus, `aria-sort`; `role="status"`/`aria-live=polite` summaries & toasts, `aria-live=off` countdown with a polite outer region and **no minute-by-minute SR chatter**; `<dialog>` semantics (title `aria-labelledby`, Esc, focus return to opener) — use Radix Dialog equivalent; native `<dialog>` is acceptable but test in WP 6.x browsers; row geometry must not shift on hover; 40px touch targets ≤782px (already in `admin-responsive` spec); zoom/long labels/RTL.
- Colour contrast: V8 muted `#68716d` on `#f6f6f3` ≈ 4.8:1 (ok); badge amber/green on tinted backgrounds, hatched buffer blocks need non-colour cues (legend present). Verify with axe in e2e.
- Plugin baseline: 73 `aria-` attributes in admin; Radix primitives provide most semantics — keep using them.

### 11.6 Breakpoints used in the concept CSS (grep of `@media`/`@container`)
| File | Queries |
|---|---|
| `style.css` | `max-width:1350`, `1200`, `1100`, `1000`, `782`, `600`; `min:1001 and max:1150`; `max-height:840`; `prefers-reduced-motion: no-preference` (L1670) / `reduce` (L725, L1734); `(max-width:782px)` (L1768) |
| `motion.css` | `max-width:950`, `730`; `reduce` |
| `admin.css` | `max-width:1180`, `1000`, `760`; `max-height:840`; `no-preference` |
| `services.css` | `max-width:1250`, `1000`, `870`, `630`; `min:1001`; `min:1001 and max:1130`; `max-height:840`; `no-preference` |
| `bookings.css` | `max-width:1250`, `1000`, `760`, `395`; `min:1001 and max:1110`; `max-height:840`; `no-preference` |
| `clients.css` | `max-width:1250`, `1000`, `630`, `375`; `min:1001`; `min:1001 and max:1155 \| max:850`; `min:1001 and max:1110 \| max:630`; `max-height:840`; `no-preference` |
| `payments.css` | `max-width:1250`, `760`, `530`, `375`; `min:1001 and max:1140 \| max:700`; `min:1001 and max:1100`; `min:761 and max:1000`; `max-height:840`; `no-preference` |
| `settings.css` | `max-width:1200`, `1000`, `760`, `620`, `520`; `min:761 and max:1000`; `max-height:840`; `no-preference` |
| `studio.css` / `showcase.css` | review/gallery only (`1280/1180/1000/760`, `1100/940/745/360`; **do not port**) |
| `visitor.css` | `@container solo (max-width: 935px / 810px / 630px / 480px / 340px)`, `@container solo (min-width: 811px)`; `@media (hover:hover)`, `(max-height:820px)`, `prefers-reduced-motion: no-preference/reduce` |
- Consolidate to a token set in code: **1350, 1250, 1200/1180, 1100, 1000, 782 (WP), 760, 630, 530, 375** (admin) and container widths **935/810/630/480/340** (visitor). Plugin's current breakpoints: 1100, 782, 600 (+ Tailwind defaults) — V8 needs ~8 more, so document them as CSS custom media / container tokens rather than ad-hoc.
- Verification viewports from the handoff: 1920×972, 1366×768, 1024, 820, phone; normal and folded WP menu.

### 11.7 Testing/tooling readiness
- Existing: PHPUnit unit + integration (WP+MySQL), Jest (`wp-scripts test-unit-js`), Playwright e2e (`tests/e2e/*.spec.ts`, fixtures `bookings.php`, `reset.php`), lint/Plugin Check. Concept ships `verify.cjs` / `verify-visitor.cjs` (static concept only).
- Missing: visual-regression harness against V8 PNGs (pixel tolerance per viewport), theme-hostility e2e, axe checks, reduced-motion e2e, DST/time-zone data tests for new aggregates, seeded fixture set that mirrors concept data (the live fixture has zero bookings → populated screens cannot be compared today).
- **Spec deltas required** (OpenSpec): `admin-dashboard` (retain revenue rules; add period stats, calendar, attention, setup states), `admin-bookings` (views/filters/sort/per_page/export parity, week timeline; reconcile “Admin cannot set Pending” & “Approved bookings are labelled Confirmed” with Pending tab / Confirm), `admin-clients` (filters/sort/export), `admin-settings` (7 sections, search, draft), `admin-settings-api` (`form_design`; payments read-only unchanged), `customer-booking-form` (3 designs, theme isolation, fonts; “Shared design tokens resolve inside Shadow DOM” and “Admin panel styling is unaffected” need MODIFIED), `booking-types` (bookings_count/filters), `admin-responsive` (new breakpoints), `localization` (RTL/plurals), `release-compliance` (font licences).

---

## 12. Dependency / sequencing hints for the roadmap

1. Design system + shell + CSS scoping + fonts + prefs (blocks everything visual).
2. Server query layer (shared scopes: `Booking::inView/filtered`, `Payment::forAdmin`, `Receipts`, `Booking::clientAggregates` params, `BookingType::withBookingsCount`) — can run in parallel with (1); each endpoint with PHPUnit.
3. Services → Bookings (+ dialogs, week timeline) → Clients → Payments → Dashboard (needs bookings dialog + stats) → Settings (global draft; Stripe dialog; `form_design`) → Onboarding/page manager (needs `edit_url`, dashboard) → Visitor form (needs `form_design`, owner config, fonts, hostile-theme test) → release polish (POT, uninstall, a11y/motion sweep, visual regression, spec archive).
4. Decisions needed from owner before coding: Pending/Needs-attention semantics & Confirm booking; prefs persistence; Literata vs Cardo; `timezone_mode`/`buffer_before` fate; plugin top-bar variant; dialogs vs drawers; per-page sizes (6/7 vs 10); RTL policy for visitor form; whether to add `bookings.payment_id` index / email-key index (migration + uninstall + idempotent `dbDelta`).

---

## 13. Screenshots produced (`/tmp/claude-0/s/568823212119/scratchpad/audit/`)
`current-dashboard.png`, `current-booking_types.png` (Services), `current-bookings.png`, `current-clients.png`, `current-payments.png`, `current-settings.png`, `current-customer-form.png`, plus `*-full.png` full-page variants of each admin screen, `current-customer-form-hostile-theme.png`, `current-dashboard-390.png`, `current-dashboard-1024.png`, `current-bookings-1024.png`. Scripts: `shots.js`, `shots2.js` (same folder).
