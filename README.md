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
Solo Booking admin menu, then place the `[solo-booking]` shortcode on any page to
render the customer booking form.

## Development

| Task | Command |
|---|---|
| Watch & rebuild the UI | `cd ui && npm run dev` |
| Type-check the UI | `cd ui && npm run typecheck` |
| Lint / format the UI | `cd ui && npm run lint:js` · `npm run format` |
| Run PHP tests | `composer test` |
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
| `routes/api.php` | REST route definitions |
| `ui/src/features/` | Admin panel (TypeScript) |
| `ui/src/frontend/` | Customer booking form (Shadow DOM) |

PHPUnit tests cover the pure-logic core — timezone/DST, slot generation, and money
math. See [CLAUDE.md](./CLAUDE.md) for conventions, key architecture decisions, and
the production-readiness roadmap.
