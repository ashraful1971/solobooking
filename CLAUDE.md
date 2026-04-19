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
| Styling | Tailwind v4 CSS-first config (`ui/src/input.css`) |
| Components | Shadcn/ui (new-york), Radix UI primitives |
| State | Zustand (global), TanStack Query (server state) |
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
│   │   └── helpers.php       # global app() function
│   ├── App/
│   │   ├── Http/Controllers/ # Thin HTTP handlers only — delegate to services
│   │   ├── Http/Middlewares/ # AuthMiddleware etc.
│   │   ├── Models/           # Active Record style — Model::query() → QueryBuilder
│   │   └── Services/         # Business logic lives here
│   ├── Migrations/           # dbDelta-based; always implement both up() and down()
│   ├── Hooks/                # WordPress action/filter subscribers
│   ├── Enums/                # PHP 8.1 backed enums (BookingStatus, PaymentMethod)
│   └── Menus/                # Admin menu registration
├── routes/api.php            # Route definitions only — no logic
├── configs/                  # Menu config arrays
├── resources/views/          # PHP email templates
└── ui/                       # ALL frontend code and tooling
    ├── package.json
    ├── webpack.config.js     # output.path → ../build
    ├── src/
    │   ├── index.js          # Admin panel entry
    │   ├── frontend/         # Customer-facing booking form (Shadow DOM)
    │   ├── components/ui/    # Shadcn primitives
    │   ├── pages/            # Admin page components
    │   ├── hooks/            # Custom React hooks
    │   └── context/          # React context / Zustand stores
    └── input.css             # Tailwind v4 CSS-first config
```

### Key Architecture Decisions (don't undo without discussion)

- **No Repository pattern** — Services call Models directly (`Booking::query()->...`). Complex reusable queries live as static scope methods on the Model.
- **No external DI library** — Custom `Container` in `classes/Core/Container.php`.
- **`Application extends Container`** — app IS the container. Use `app()` / `app(Class::class)`.
- **Tailwind prefix removed** — v4 uses no prefix; Shadow DOM isolates the customer form.
- **`build/` at plugin root** — PHP enqueues from `SOLO_BOOKING_PLUGIN_PATH/build/`. Webpack output path set to `../build` relative to `ui/`.
- **Text domain** — always `'solo-booking'`, never `'crowdfunding'` (legacy leftover).
- **Migration order** — `CreateBookingTypesTable → CreateBookingsTable → CreatePaymentsTable → CreateOptionsTable`. `undo_migrations()` runs them in reverse.

### Conventions

- **Controllers** — validate input, call a service, return a Response. No DB calls, no business logic.
- **Services** — own business logic. May call Models. Fire `do_action('solo_booking/event_name', ...)` at key lifecycle points.
- **Models** — extend `Model`. Static query scopes for reusable queries. No HTTP awareness.
- **Migrations** — always implement `down()`. Use `$wpdb->get_charset_collate()`. Follow `dbDelta` spacing rules (two spaces before PRIMARY KEY).
- **Hooks** — extend `BaseHook`. Return type of `get_type()` is `BaseHook::ACTION` or `BaseHook::FILTER`.
- **Status constants** — use `BookingStatus` and `PaymentMethod` class constants everywhere (e.g. `BookingStatus::PENDING`). Never raw strings for status values. These are final classes with string constants, NOT PHP 8.1 enums — do not convert back to enums.
- **No comments** unless the WHY is non-obvious. No multi-line docblocks on simple methods.

### Phase Progress

| # | Phase | Status |
|---|---|---|
| 1 | Move frontend tooling into `ui/` | ✅ Done |
| 2 | Update all packages to latest | ✅ Done |
| 3 | Fix migration bug + DB schema hardening | ✅ Done |
| 4 | Lightweight DI container | ✅ Done |
| 5 | Service layer + Form Requests + expanded validation | ⏳ Next |
| 6 | SlotGenerator refactor + transient caching | — |
| 7 | Security hardening (rate limiting, webhook sig, permissions) | — |
| 8 | Frontend — TanStack Query + Zustand | — |
| 9 | Full TypeScript migration | — |
| 10 | Code quality tooling (ESLint, PHPCS, PHPUnit) | — |
