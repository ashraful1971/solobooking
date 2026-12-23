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
| Styling | Admin: Tailwind v4 CSS-first, design system in `resources/js/design-system/` (tokens → `@theme inline`). Visitor form: plain layered CSS in `resources/js/frontend/styles/` + `designs/*/` (no Tailwind) |
| Components | Own atoms/molecules/organisms on Radix UI primitives (dialog, alert dialog, dropdown menu, popover, switch, toast, tooltip), `class-variance-authority` |
| State | TanStack Query (server state); UI state stays local |
| Build | Webpack (`webpack.config.js`) → outputs to `build/` |
| DB | WordPress `wpdb`, custom `QueryBuilder`, Laravel-style migrations (`Core\Database\Schema`) |
| Payments | Stripe REST API via the WordPress HTTP API (`Services\Payment\StripeClient`); no bundled SDK, so other plugins' copies cannot clash |

### Conventions: read first

**[docs/CONVENTIONS.md](docs/CONVENTIONS.md) is binding for all PHP**: folders, the request path
(Route → Middleware → FormRequest → Controller → Service → Model, Resource → JSON), naming, docblocks with
`@since`, and the steps for adding a feature. `tests/Unit/ArchitectureTest.php` and `composer lint` enforce it.
Read it before writing PHP.

### Directory Layout

```
solo-booking/
├── solo-booking.php          # Plugin header, constants, boot — no logic
├── bootstrap/app.php         # Bindings, migrations, hooks, shortcodes, routes
├── routes/api.php            # REST routes — no logic
├── config/                   # Static configuration (admin menu)
├── app/                      # The plugin: Http/{Controllers,Middleware,Requests,Resources}, Models,
│                             #   Services/<Area>, DTOs, Constants, Contracts, Exceptions, Hooks,
│                             #   Admin/Menus, Shortcodes, Support
├── core/                     # The framework: Foundation, Http, Routing, Validation, Database, View,
│                             #   WordPress, Support, Contracts, Exceptions — never imports app/
├── database/migrations/      # One Schema::create() class per table, with up() and down()
├── resources/
│   ├── views/                # PHP email templates
│   └── js/                   # ALL frontend code (package.json and tool configs are at the root)
│       ├── index.tsx         # Admin panel entry
│       ├── frontend/         # Customer-facing booking form (closed Shadow DOM; Coast/Bloom/Tempo designs; see its README.md)
│       ├── blocks/           # Booking form block (design attribute)
│       ├── design-system/    # admin.css entry, tokens, theme, scoped reset, barrier, motion, shell, subset fonts
│       ├── components/       # atoms/ molecules/ organisms/ (presentational)
│       ├── layout/           # AppShell, PageLayout, layout preferences, WP menu sync
│       ├── features/         # Admin screens; each has api.ts (TanStack Query hooks)
│       ├── shared/           # Code shared by several screens (booking editor, setup state)
│       ├── lib/              # API client, queryClient, Intl formatting, money
│       └── hooks/            # Shared React hooks
├── tests/                    # Unit, Integration (real WP + MySQL), e2e (Playwright)
└── build/                    # Compiled assets, not committed
```

### Key Architecture Decisions (don't undo without discussion)

- **No Repository pattern** — Services call Models directly (`Booking::query()->...`). Complex reusable queries live as static scope methods on the Model.
- **No external DI library** — Custom `Container` in `core/Foundation/Container.php`. Constructor injection everywhere; interfaces are bound in `bootstrap/app.php`.
- **Injected requests** — `Core\Routing\ControllerDispatcher` fills in controller parameters: a `FormRequest` (sanitized and validated), URL values, services.
- **`app()` only where WordPress creates the object** — hooks and shortcodes exist on every page load, so they resolve services when they run; resources and form requests use it for formatting helpers. Services and controllers take constructor arguments.
- **`Application extends Container`** — app IS the container. Use the namespaced `app()` / `app(Class::class)` (`use function Techimium\SoloBooking\app;`). Never add unprefixed globals.
- **Tailwind prefix removed** — v4 uses no prefix. The customer form is isolated by its Shadow DOM; the admin app by CSS layers: all admin CSS is layered, utilities are scoped to `#solo-booking, #solo-booking-portal`, and one unlayered `revert-layer` barrier (`design-system/barrier.css`) keeps WP admin CSS out. Only the barrier and the body-canvas rule in `shell.css` are unlayered.
- **Frontend boundaries** — imports go one way: `features → shared → layout → components → hooks → lib`; features never import each other, atoms never import molecules or organisms, and `frontend/` shares only `lib/` and `types/` with the admin app. ESLint `import/no-restricted-paths` enforces it (`.eslintrc.js`; a new feature folder is covered automatically). A large screen keeps its state in a `use<Screen>Screen.ts` hook.
- **Admin components** — style with token-backed classes only; no static `style={{}}` in `components/**` or `layout/**` (ESLint `react/forbid-dom-props`), a dynamic value goes in a CSS custom property behind `-- dynamic`. Logical properties only (`ms-*`, `start-*`, `margin-inline`); never set `direction`. Overlays portal into `#solo-booking-portal` (`lib/portal.ts`).
- **`build/` at plugin root** — PHP enqueues from `SOLO_BOOKING_PLUGIN_PATH/build/`. Tailwind scans `resources/js` only (`postcss.config.js`).
- **Text domain** — always `'solo-booking'`, never `'crowdfunding'` (legacy leftover).
- **Migrations** — listed in `bootstrap/app.php` (`withMigrations`); written with `Schema`/`Blueprint` (no SQL). While the plugin is unreleased, change the `Create*` migration itself and reinstall; after 1.0.0 ships, never edit one, append new ones at the end. `Migrator` runs each once per site (names in the option `sb_migrations`), looking for new ones when `sb_db_version` differs from `SOLO_BOOKING_VERSION`. Uninstall is the standalone `uninstall.php`: anything new (tables, options, cron hooks, transients) must be removed there. Tables are InnoDB (transactions + FKs).
- **Models** — `$fillable` guards writes (unlisted keys are dropped), `$casts`, `$hidden`, `belongsTo`/`hasMany` + `with()`, `findOrFail()` (→ 404). Raw SQL only in `Core\Database`, `selectRaw()`/`orderByRaw()` scopes on models and `uninstall.php`. `created_at`/`updated_at` are written in UTC on every model.
- **Concurrency** — booking time writes go through `Services\Booking\SlotGuard` (MySQL advisory lock via `Core\Database\DB::withLock` + a transaction). Never insert/update a booking's slot outside it, or double-booking becomes possible.
- **Card payments** — `Services\Payment\CardPayments` is the only place that records one: the webhook, the visitor's return (`POST /manage/{token}/payment`) and the expiry sweep (`UnpaidCardHolds`) all end in `settle()`. Anything that ends a booking must `close()` its open payment first, outside the booking lock (it calls Stripe).
- **Payments belong to a booking** — `payments.booking_id`; one booking, many payments, each with a `PaymentPurpose` (deposit, full, balance). `Booking::payment()` is the first one, made with the booking, and the only one that can be open or a card payment. After changing a payment call `$booking->updatePaidAmount()`, never write `paid_amount` yourself; what is still owed is `balanceDue()`.
- **Facts are stored when they happen** — a booking keeps the `service_name`, `currency` and `source` it was made with, and who cancelled it and when. Show and export those, not today's service or setting; totals count only `BusinessProfile::currency()`.
- **Timezone** — UTC is authoritative (stored alongside the business-local copy). Parse business wall-clock times ONLY via `TimezoneService::parseWallTime()`, which returns null for non-existent spring-forward times. A slot's end always derives from the booking-type duration, never the client. Changing `business_timezone` goes through `Services\Schedule\TimezoneChange`: upcoming bookings keep their UTC time, time off keeps its local dates.

### Commands

| Task | Command |
|---|---|
| Unit tests | `composer test` |
| Integration tests (real WP + MySQL) | `composer test:integration` (env `WP_TESTS_DB_*`, defaults wp_tests / wp / wp / localhost) |
| PHP lint | `composer lint` |
| UI | `npm run typecheck && npm run build && npm run lint:js && npm test` |
| Browser e2e | `bin/e2e-setup.sh` (env `E2E_WP_PATH`, `E2E_BASE_URL`, `E2E_WP_CLI`), serve WP with `php -S`, then `npm run e2e` |
| Visual | `npm run visual:regress` (baselines) · `npm run visual:compare` (plugin vs `design-concepts/coast-v8`) · WP.org screenshots: `npx playwright test -c playwright.visual.config.ts wporg-screenshots.spec.ts` |
| Fonts | `bin/subset-fonts.sh` (fonttools) after changing a bundled font |
| Release zip / POT / version | `bin/build-release.sh` · `bin/make-pot.sh` · `bin/check-version.sh` |

### Conventions

- **Services** — fire `HookName` actions at key lifecycle points.
- **Migrations** — always implement `down()`. See "Migrations" in docs/CONVENTIONS.md.
- **Status constants** — use `BookingStatus` and `PaymentMethod` class constants everywhere (e.g. `BookingStatus::PENDING`). Never raw strings for status values. These are final classes with string constants, NOT PHP 8.1 enums — do not convert back to enums.
- **Deposit type** — use `DepositType::FIXED` / `DepositType::PERCENT` constants, never raw `'fixed'` / `'percent'` strings.
- **Money** — stored/computed as integer minor units (cents) via `Support\Money` and `Support\Pricing`. Never float math for amounts. (Schema conversion lands with the frontend money rework.)
- **PHP 7.4 floor** — `PHPCompatibilityWP` enforces it in lint (`testVersion 7.4-`).
- **Comments inside code** — only when the WHY is non-obvious.

### Production-Readiness Roadmap

The framework, service layer, DI, migrations, SlotGenerator and security basics
are in place. Current hardening/finishing status:

| Phase | Scope | Status |
|---|---|---|
| Tests & CI | Unit + WP integration suites, Jest, Playwright e2e; lint/compat, Plugin Check, release zip | ✅ Done |
| Data integrity | InnoDB, FKs, indexes, transactions + advisory lock → no double-booking | ✅ Done |
| Timezone / DST | Centralized parsing, spring-forward handling, DST test matrix | ✅ Done |
| Payment integrity | Reserve-then-pay, idempotency key, payment matches booking/amount/currency, confirmed without the webhook too, failed card keeps slot until 30-min expiry (then cancelled at Stripe), disputes reported, cash = pay at appointment | ✅ Done |
| Server-side validation | Reject slots the business doesn't actually offer (`SlotService`) | ✅ Done |
| Architecture cleanup | Rate-limit dedup, Log fallback, PHP 7.4 floor + compat lint | ✅ Done |
| Money → integer cents | Schema + API + UI all in cents | ✅ Done |
| Frontend modernization | Full TypeScript, TanStack Query, single API client, Intl locale formatting | ✅ Done |
| Blocked dates / time off | Unified `sb_schedule_exceptions` table — engine, REST API, and owner UI | ✅ Done |
| v1 self-service | Customer cancel link, reminder/cancel/reschedule emails, admin New Booking + Mark as paid, Get started checklist | ✅ Done |
| Free-version extras | Booking form block, editable client emails (`Support\EmailTemplates`), bookings CSV export (`Support\Csv`), Clients screen (derived from bookings, no table) | ✅ Done |
| Google Calendar sync | OAuth, busy-event import, booking push | ⏳ Deferred (post-1.0) |
| Release polish | Uninstall, i18n + POT, a11y, readme.txt, QA | ✅ Done |
| Laravel-style restructure | `app/`, `core/`, `database/`, `resources/`; injected form requests, DTOs, resources, enforced conventions | ✅ Done |
| Coast V8 redesign | Every admin screen, Payments screen, Coast/Bloom/Tempo visitor forms, block + shortcode `design`, Stripe setup, release QA (`openspec/changes/v8-*`, `docs/redesign/`) | ✅ Done |

> No Zustand: TanStack Query owns server state; UI state stays local.
> Deferred past 1.0: Google Calendar sync, calendar grid view, customer self-reschedule, dashboard sparklines.
