# Solo Booking — Claude Code Guidelines

## Behavioral Rules (Karpathy / LLM Coding Pitfalls)

> These apply to every task, every phase. No exceptions.

**Tradeoff:** These guidelines bias toward caution over speed. For trivial tasks, use judgment.

### 1. Think Before Coding

**Don't assume. Don't hide confusion. Surface tradeoffs.**

Before implementing:

- State your assumptions explicitly. If uncertain, ask.
- If multiple interpretations exist, present them — don't pick silently.
- If a simpler approach exists, say so. Push back when warranted.
- If something is unclear, stop. Name what's confusing. Ask.

### 2. Simplicity First

**Minimum code that solves the problem. Nothing speculative.**

- No features beyond what was asked.
- No abstractions for single-use code.
- No "flexibility" or "configurability" that wasn't requested.
- No error handling for impossible scenarios.
- If you write 200 lines and it could be 50, rewrite it.

Ask yourself: *"Would a senior engineer say this is overcomplicated?"* If yes, simplify.

### 3. Surgical Changes

**Touch only what you must. Clean up only your own mess.**

When editing existing code:

- Don't "improve" adjacent code, comments, or formatting.
- Don't refactor things that aren't broken.
- Match existing style, even if you'd do it differently.
- If you notice unrelated dead code, mention it — don't delete it.

When your changes create orphans:

- Remove imports/variables/functions that **your** changes made unused.
- Don't remove pre-existing dead code unless asked.

**The test: every changed line should trace directly to the user's request.**

### 4. Goal-Driven Execution

**Define success criteria. Loop until verified.**

Transform tasks into verifiable goals:

- "Add validation" → "Write tests for invalid inputs, then make them pass"
- "Fix the bug" → "Write a test that reproduces it, then make it pass"
- "Refactor X" → "Ensure tests pass before and after"

For multi-step tasks, state a brief plan before touching any file:

```
1. [Step] → verify: [check]
2. [Step] → verify: [check]
3. [Step] → verify: [check]
```

Strong success criteria let you loop independently. Weak criteria ("make it work") require constant clarification.

---

## Project: Solo Booking Plugin

### Stack

| Layer | Technology |
|---|---|
| PHP | 7.4+ minimum, PSR-4 via Composer, namespace `Techimium\SoloBooking` |
| Frontend | React (via `@wordpress/scripts`), TypeScript (Phase 9+) |
| Styling | Admin: Tailwind v4 CSS-first, design system in `ui/src/design-system/` (tokens → `@theme inline`). Visitor form: plain layered CSS in `ui/src/frontend/styles/` + `designs/*/` (no Tailwind) |
| Components | Own atoms/molecules/organisms on Radix UI primitives (dialog, alert dialog, dropdown menu, popover, switch, toast, tooltip), `class-variance-authority` |
| State | TanStack Query (server state); UI state stays local |
| Build | Webpack (`ui/webpack.config.js`) → outputs to `build/` at plugin root |
| DB | WordPress `wpdb`, custom `QueryBuilder`, migrations via `dbDelta` |
| Payments | Stripe (via `stripe/stripe-php`) |

### Directory Layout

```
solo-booking/
├── solo-booking.php          # Plugin entry point — boot only, no logic
├── classes/
│   ├── Core/                 # Framework: Container, Application, Route, Request, Response…
│   │   ├── Container.php     # DI container — bind/singleton/instance/make/bound
│   │   ├── Application.php   # extends Container; singleton; boots hooks/migrations
│   │   └── helpers.php       # namespaced Techimium\SoloBooking\app() helper
│   ├── App/
│   │   ├── Http/Controllers/ # Thin HTTP handlers only — delegate to services
│   │   ├── Http/Middlewares/ # AuthMiddleware, rate limits etc.
│   │   ├── Http/Requests/    # Input validation rules per endpoint
│   │   ├── Models/           # Active Record style — Model::query() → QueryBuilder
│   │   └── Services/         # Business logic lives here
│   ├── Migrations/           # dbDelta-based; always implement both up() and down()
│   ├── Hooks/                # WordPress action/filter subscribers
│   ├── Enums/                # final classes of string constants (BookingStatus, PaymentStatus…)
│   ├── Shortcodes/           # [solo-booking] (design attribute)
│   ├── Support/              # Money, Pricing, Period, Csv, EmailTemplates…
│   └── Menus/                # Admin menu registration
├── routes/api.php            # Route definitions only — no logic
├── configs/                  # Menu config arrays
├── resources/views/          # PHP email templates
└── ui/                       # ALL frontend code and tooling
    ├── package.json
    ├── webpack.config.js     # output.path → ../build
    ├── src/
    │   ├── index.tsx         # Admin panel entry
    │   ├── frontend/         # Customer-facing booking form (closed Shadow DOM; Coast/Bloom/Tempo designs; see its README.md)
    │   ├── blocks/           # Booking form block (design attribute)
    │   ├── design-system/    # admin.css entry, tokens, theme, scoped reset, barrier, motion, shell, subset fonts
    │   ├── components/       # atoms/ molecules/ organisms/ (presentational) + ui/ (toast)
    │   ├── layout/           # AppShell, PageLayout, layout preferences, WP menu sync
    │   ├── features/         # Admin screens; each has api.ts (TanStack Query hooks)
    │   ├── shared/           # Code shared by several screens (booking editor, setup state)
    │   ├── lib/              # API client, queryClient, Intl formatting, money
    │   └── hooks/            # Shared React hooks
```

### Key Architecture Decisions (don't undo without discussion)

- **No Repository pattern** — Services call Models directly (`Booking::query()->...`). Complex reusable queries live as static scope methods on the Model.
- **No external DI library** — Custom `Container` in `classes/Core/Container.php`.
- **`Application extends Container`** — app IS the container. Use the namespaced `app()` / `app(Class::class)` (`use function Techimium\SoloBooking\app;`). Never add unprefixed globals.
- **Tailwind prefix removed** — v4 uses no prefix. The customer form is isolated by its Shadow DOM; the admin app by CSS layers: all admin CSS is layered, utilities are scoped to `#solo-booking, #solo-booking-portal`, and one unlayered `revert-layer` barrier (`design-system/barrier.css`) keeps WP admin CSS out. Only the barrier and the body-canvas rule in `shell.css` are unlayered.
- **Admin components** — style with token-backed classes only; no static `style={{}}` in `components/**` or `layout/**` (ESLint `react/forbid-dom-props`), a dynamic value goes in a CSS custom property behind `-- dynamic`. Logical properties only (`ms-*`, `start-*`, `margin-inline`); never set `direction`. Overlays portal into `#solo-booking-portal` (`lib/portal.ts`).
- **`build/` at plugin root** — PHP enqueues from `SOLO_BOOKING_PLUGIN_PATH/build/`. Webpack output path set to `../build` relative to `ui/`.
- **Text domain** — always `'solo-booking'`, never `'crowdfunding'` (legacy leftover).
- **Migrations** — listed in `solo-booking.php` (`with_migrations`); while the plugin is unreleased, change the `Create*` migration itself instead of adding an upgrade migration; after 1.0.0 ships, append new ones at the end. They re-run whenever `sb_db_version` differs from `SOLO_BOOKING_VERSION`, so they must be idempotent (dbDelta). Uninstall is the standalone `uninstall.php`: anything new (tables, options, cron hooks, transients) must be removed there. Tables are InnoDB (transactions + FKs).
- **Models** — `$fillable` guards writes (unlisted keys are dropped), `$casts`, `$hidden`, `belongsTo`/`hasMany` + `with()`, `findOrFail()` (→ 404). Raw SQL only in `Core\DB`, `QueryBuilder::raw`, migrations and `uninstall.php`.
- **Concurrency** — booking time writes go through `BookingService::withSlotGuard()` (MySQL advisory lock via `Core\DB::withLock` + a transaction). Never insert/update a booking's slot outside it, or double-booking becomes possible.
- **Timezone** — UTC is authoritative (stored alongside the business-local copy). Parse business wall-clock times ONLY via `TimezoneService::parseWallTime()`, which returns null for non-existent spring-forward times. A slot's end always derives from the booking-type duration, never the client.

### Commands

| Task | Command |
|---|---|
| Unit tests | `composer test` |
| Integration tests (real WP + MySQL) | `composer test:integration` (env `WP_TESTS_DB_*`, defaults wp_tests / wp / wp / localhost) |
| PHP lint | `composer lint` |
| UI | `cd ui && npm run typecheck && npm run build && npm run lint:js && npx wp-scripts test-unit-js` |
| Browser e2e | `bin/e2e-setup.sh` (env `E2E_WP_PATH`, `E2E_BASE_URL`, `E2E_WP_CLI`), serve WP with `php -S`, then `npm run e2e` |
| Visual | `npm run visual:regress` (baselines) · `npm run visual:compare` (plugin vs `design-concepts/coast-v8`) · WP.org screenshots: `npx playwright test -c playwright.visual.config.ts wporg-screenshots.spec.ts` |
| Fonts | `bin/subset-fonts.sh` (fonttools) after changing a bundled font |
| Release zip / POT / version | `bin/build-release.sh` · `bin/make-pot.sh` · `bin/check-version.sh` |

### Conventions

- **Controllers** — validate input, call a service, return a Response. No DB calls, no business logic.
- **Services** — own business logic. May call Models. Fire `do_action('solo_booking/event_name', ...)` at key lifecycle points.
- **Models** — extend `Model`. Static query scopes for reusable queries. No HTTP awareness.
- **Migrations** — always implement `down()`. Use `$wpdb->get_charset_collate()`. Follow `dbDelta` spacing rules (two spaces before PRIMARY KEY).
- **Hooks** — extend `BaseHook`. Return type of `get_type()` is `BaseHook::ACTION` or `BaseHook::FILTER`.
- **Status constants** — use `BookingStatus` and `PaymentMethod` class constants everywhere (e.g. `BookingStatus::PENDING`). Never raw strings for status values. These are final classes with string constants, NOT PHP 8.1 enums — do not convert back to enums.
- **Deposit type** — use `DepositType::FIXED` / `DepositType::PERCENT` constants, never raw `'fixed'` / `'percent'` strings.
- **Money** — stored/computed as integer minor units (cents) via `Support\Money` and `Support\Pricing`. Never float math for amounts. (Schema conversion lands with the frontend money rework.)
- **PHP 7.4 floor** — target PHP 7.4+. No `match`, enums, `readonly`, nullsafe `?->`, constructor promotion, or named args. `PHPCompatibilityWP` enforces this in lint (`testVersion 7.4-`).
- **No comments** unless the WHY is non-obvious. No multi-line docblocks on simple methods.

### Production-Readiness Roadmap

The framework, service layer, DI, migrations, SlotGenerator and security basics
are in place. Current hardening/finishing status:

| Phase | Scope | Status |
|---|---|---|
| Tests & CI | Unit + WP integration suites, Jest, Playwright e2e; lint/compat, Plugin Check, release zip | ✅ Done |
| Data integrity | InnoDB, FKs, indexes, transactions + advisory lock → no double-booking | ✅ Done |
| Timezone / DST | Centralized parsing, spring-forward handling, DST test matrix | ✅ Done |
| Payment integrity | Reserve-then-pay, idempotency key, webhook matches booking/amount/currency, failed card keeps slot until 30-min expiry, cash = pay at appointment | ✅ Done |
| Server-side validation | Reject slots the business doesn't actually offer (`SlotService`) | ✅ Done |
| Architecture cleanup | Rate-limit dedup, Log fallback, PHP 7.4 floor + compat lint | ✅ Done |
| Money → integer cents | Schema + API + UI all in cents | ✅ Done |
| Frontend modernization | Full TypeScript, TanStack Query, single API client, Intl locale formatting | ✅ Done |
| Blocked dates / time off | Unified `sb_schedule_exceptions` table — engine, REST API, and owner UI | ✅ Done |
| v1 self-service | Customer cancel link, reminder/cancel/reschedule emails, admin New Booking + Mark as paid, Get started checklist | ✅ Done |
| Free-version extras | Booking form block, editable client emails (`Support\EmailTemplates`), bookings CSV export (`Support\Csv`), Clients screen (derived from bookings, no table) | ✅ Done |
| Google Calendar sync | OAuth, busy-event import, booking push | ⏳ Deferred (post-1.0) |
| Release polish | Uninstall, i18n + POT, a11y, readme.txt, QA | ✅ Done |
| Coast V8 redesign | Every admin screen, Payments screen, Coast/Bloom/Tempo visitor forms, block + shortcode `design`, Stripe setup, release QA (`openspec/changes/v8-*`, `docs/redesign/`) | ✅ Done |

> No Zustand: TanStack Query owns server state; UI state stays local.
> Deferred past 1.0: Google Calendar sync, calendar grid view, customer self-reschedule, dashboard sparklines.
