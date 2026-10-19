## Why

`@wordpress/i18n` is not a dependency of `ui/package.json`, and a search for `__(`, `_x(`,
`sprintf(`, or any `@wordpress/i18n` import across all of `ui/src/` returns zero matches. Every
user-facing string in both the admin panel and the customer-facing booking form — labels, button
text, validation messages, empty/error states, toast copy — is a hardcoded English literal. The
shipped `languages/solo-booking.pot` has 73 message ids, all sourced from PHP; none come from the
React code. This is a WordPress.org guideline gap on its own (a plugin claiming translation
support must actually translate its full interface, not half of it), and it makes the plugin
unusable as configured for any business that runs their WordPress site in a language other than
English — despite the plugin's timezone and locale-aware booking logic otherwise being genuinely
international-ready.

## What Changes

- `@wordpress/i18n` is added as a UI dependency, and every hardcoded user-facing string in
  `ui/src/` (admin panel and customer form) is wrapped with `__()` / `_x()` / `sprintf()` from
  that package, using the `'solo-booking'` text domain — the same domain already used
  consistently on the PHP side.
- Both enqueued script bundles (`solo-booking-bundle` for admin,
  `solo-booking-frontend-script` for the customer form) are wired to WordPress's script
  translation mechanism so a translated `.json` file for the visitor's locale is actually loaded
  in the browser.
- `languages/solo-booking.pot` is regenerated to include the newly-extracted JS strings
  alongside the existing PHP ones.
- No behavior change — this is a translatability change; with no translation installed, the UI
  reads identically to today (the English source strings are always the fallback).

## Capabilities

### New Capabilities
- `localization`: the requirement that every user-facing string across both PHP and JavaScript
  is translatable under the `solo-booking` text domain, and that translations are actually
  loaded for both admin and customer-facing bundles.

## Impact

- Every file under `ui/src/features/`, `ui/src/frontend/`, `ui/src/components/`,
  `ui/src/layout/`, `ui/src/hooks/` (for user-facing toast/error copy) that currently contains
  a hardcoded string — a large, mechanical change across ~65 files per the release audit
- `ui/package.json` (new dependency)
- `classes/Hooks/Actions/EnqueueScriptsAdmin.php` (`wp_set_script_translations` call)
- `classes/Shortcodes/BookingForm.php` (`wp_set_script_translations` call)
- `languages/solo-booking.pot` (regenerated)
