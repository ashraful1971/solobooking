# Solo Booking

A booking plugin for solo business owners — services, availability, deposits, and
Stripe or cash payments. It runs on a small custom framework (DI container, router,
query builder) with a React admin panel and a Shadow-DOM customer booking form.

## Requirements

- PHP 7.4+ and WordPress 6.2+
- [Composer](https://getcomposer.org/) for PHP dependencies
- Node 18+ for the UI build
- A Stripe account for card payments (optional — cash works without it)

## Getting started

```bash
# PHP dependencies (post-install also configures the phpcs standards)
composer install

# Frontend dependencies and a production build (outputs to ./build)
npm install
npm run build
```

Activate the plugin in WordPress, configure availability and payments under the
Solo Booking admin menu, then add the Booking form block or the `[solo-booking]`
shortcode (optionally `design="coast|bloom|tempo"`) to any page to render the
customer booking form.

## Development

| Task | Command |
|---|---|
| Watch & rebuild the UI | `npm run dev` |
| Type-check the UI | `npm run typecheck` |
| Lint / format the UI | `npm run lint:js` · `npm run format` |
| Run PHP unit tests | `composer test` |
| Run integration tests (real WordPress + MySQL) | `composer test:integration` (env `WP_TESTS_DB_NAME/USER/PASSWORD/HOST`) |
| Run UI unit tests | `npm test` |
| Run browser e2e | `bin/e2e-setup.sh` then `npm run e2e` (see CLAUDE.md for env) |
| Visual baselines / V8 comparison | `npm run visual:regress` · `npm run visual:compare` |
| Build the release zip | `bin/build-release.sh` → `dist/solo-booking-<version>.zip` |
| Refresh translations template | `bin/make-pot.sh` |
| Lint PHP (WPCS + PHP 7.4 compat) | `composer lint` (autofix: `composer lint:fix`) |

Webpack writes its output to `build/`; PHP enqueues the bundles from there.

## Architecture

| Path | Responsibility |
|---|---|
| `bootstrap/app.php` | What is wired up: bindings, migrations, hooks, shortcodes, routes |
| `routes/api.php` | REST routes |
| `app/Http/` | Controllers, middleware, form requests (input) and resources (output) |
| `app/Services/` | Business logic, one folder per area |
| `app/Models/` | Active-record models over the query builder |
| `app/DTOs/` · `Constants/` · `Support/` | Typed data between layers, fixed values, small helpers |
| `app/Hooks/` · `Admin/` · `Shortcodes/` | WordPress integration |
| `core/` | Framework: container, routing, HTTP, validation, database, views; never depends on `app/` |
| `database/migrations/` | Creates and changes the tables; each class runs once per site |
| `resources/views/` | Email templates |
| `resources/js/features/` · `layout/` · `design-system/` | Admin app (TypeScript, Tailwind v4 in cascade layers) |
| `resources/js/frontend/` | Customer booking form (closed Shadow DOM; Coast, Bloom and Tempo designs; see its README) |
| `resources/js/blocks/booking-form/` | Booking form block |

[docs/CONVENTIONS.md](./docs/CONVENTIONS.md) has the coding rules and the steps for adding a feature.

PHPUnit covers the pure-logic core (timezone/DST, slots, money) and, against a real
WordPress, the booking, payment, webhook, email and uninstall flows; Playwright covers
the customer and owner journeys end to end, including phone layouts. See [CLAUDE.md](./CLAUDE.md) for conventions, key architecture decisions, and
the production-readiness roadmap.
