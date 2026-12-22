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
cd ui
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
| Watch & rebuild the UI | `cd ui && npm run dev` |
| Type-check the UI | `cd ui && npm run typecheck` |
| Lint / format the UI | `cd ui && npm run lint:js` · `npm run format` |
| Run PHP unit tests | `composer test` |
| Run integration tests (real WordPress + MySQL) | `composer test:integration` (env `WP_TESTS_DB_NAME/USER/PASSWORD/HOST`) |
| Run UI unit tests | `cd ui && npx wp-scripts test-unit-js` |
| Run browser e2e | `bin/e2e-setup.sh` then `npm run e2e` (see CLAUDE.md for env) |
| Visual baselines / V8 comparison | `npm run visual:regress` · `npm run visual:compare` |
| Build the release zip | `bin/build-release.sh` → `dist/solo-booking-<version>.zip` |
| Refresh translations template | `bin/make-pot.sh` |
| Lint PHP (WPCS + PHP 7.4 compat) | `composer lint` (autofix: `composer lint:fix`) |

Webpack writes its output to `../build` (the plugin root); PHP enqueues the
bundles from there.

## Architecture

| Path | Responsibility |
|---|---|
| `classes/Core/` | Framework: DI `Container`, `Application`, `Route`, `Request`/`Response`, `QueryBuilder`, `DB` |
| `classes/App/Http/Controllers/` | Thin HTTP handlers — validate, call a service, return a `Response` |
| `classes/App/Services/` | Business logic (bookings, slots, timezone, payments) |
| `classes/App/Models/` | Active-record models over the `QueryBuilder` |
| `classes/Migrations/` · `Hooks/` · `Menus/` · `Shortcodes/` | WordPress integration |
| `classes/Support/` | Money, pricing, periods, CSV, email templates and other small helpers |
| `routes/api.php` | REST route definitions |
| `ui/src/features/` · `ui/src/layout/` · `ui/src/design-system/` | Admin panel (TypeScript, Tailwind v4 in cascade layers) |
| `ui/src/frontend/` | Customer booking form (closed Shadow DOM; Coast, Bloom and Tempo designs; see its README) |
| `ui/src/blocks/booking-form/` | Booking form block |

PHPUnit covers the pure-logic core (timezone/DST, slots, money) and, against a real
WordPress, the booking, payment, webhook, email and uninstall flows; Playwright covers
the customer and owner journeys end to end, including phone layouts. See [CLAUDE.md](./CLAUDE.md) for conventions, key architecture decisions, and
the production-readiness roadmap.
