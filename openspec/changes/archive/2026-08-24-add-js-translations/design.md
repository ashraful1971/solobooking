## Context

The UI build already uses `@wordpress/scripts` (`ui/package.json`, `wp-scripts build`), which
bundles `@wordpress/dependency-extraction-webpack-plugin` by default — any `@wordpress/i18n`
import is automatically externalized to the `wp.i18n` global and recorded in the emitted
`*.asset.php` dependency array, with no webpack config changes needed. The two script handles
that need their translations wired up are `solo-booking-bundle` (admin,
`classes/Hooks/Actions/EnqueueScriptsAdmin.php:43-49`) and `solo-booking-frontend-script`
(customer form, `classes/Shortcodes/BookingForm.php:18-27`). `languages/solo-booking.pot`
currently only contains the 73 PHP-sourced strings; regenerating it needs to also run
`@wordpress/scripts`' `make-pot` (or WP-CLI `i18n make-pot`) across `ui/src/` and merge the
result with the PHP extraction, the way `composer` already regenerates the PHP-only POT today
(see the commit history: "Regenerate POT (73 strings) for the latest translatable strings").

## Goals / Non-Goals

**Goals:**
- Every hardcoded string across ~65 files in `ui/src/` (per the release audit) is wrapped and
  extractable.
- Both bundles actually load a matching `.json` translation file at runtime when one exists,
  not just have translatable source.
- The regenerated POT is produced by a repeatable command, not a one-off manual edit.

**Non-Goals:**
- Not shipping any actual translated `.json`/`.po`/`.mo` files as part of this change — that's
  a translator/localization-team activity that happens after the strings exist to translate.
  This change makes translation possible; it doesn't produce translations.
- Not changing the PHP-side translation setup, which is already correct and complete.

## Decisions

**Decision: use `@wordpress/i18n`'s `__()`/`_x()`/`sprintf()`, matching the `'solo-booking'`
domain already used in PHP**, rather than a general-purpose JS i18n library (e.g. `i18next`).
This is the standard, and only well-supported, approach for a WordPress plugin's admin/editor
JavaScript — it's what `wp_set_script_translations()` is built to serve, and keeps one text
domain and one translator workflow (Poedit / GlotPress / loco-translate) across both PHP and JS
instead of two parallel translation systems.

**Decision: call `wp_set_script_translations('solo-booking-bundle', 'solo-booking',
plugin_dir_path(SOLO_BOOKING_PLUGIN_FILE) . 'languages')` and the equivalent for
`solo-booking-frontend-script`, immediately after each `wp_register_script()` call.** This is
the documented mechanism for WordPress to look up and inject a `wp-solo-booking-{locale}.json`
translation file (built by `wp i18n make-json`) matching the registered script handle. No
change to how the handles are registered otherwise.

**Decision: extend the existing POT regeneration step (referenced in the CLAUDE.md roadmap and
recent commit history as a `composer`-driven step) to also run `wp-scripts` string extraction
over `ui/src/` and merge the output**, rather than maintaining two separate POT files. Exact
tooling command is an implementation detail for tasks.md (likely `wp i18n make-pot . languages/solo-booking.pot --domain=solo-booking`
run after building, since WP-CLI's `make-pot` can parse both PHP and JS `__()` calls in one
pass when pointed at the whole plugin directory).

## Risks / Trade-offs

- [Risk] Wrapping ~150-200 strings across 65 files by hand is mechanical, high-volume work with
  real risk of missing some or introducing a typo in a user-facing string. → Mitigation: task
  list is organized file-by-file/screen-by-screen so review can be scoped per screen, and the
  final task requires a full repo-wide grep for remaining unwrapped literals as a completeness
  check, not just a visual spot check.
- [Risk] `sprintf()`-based strings with placeholders (e.g. "Page {n} of {total}") need translator
  comments explaining each placeholder's meaning, or translators may reorder/misuse them.
  → Mitigation: task list calls out adding a `/* translators: %1$s: ... */`-equivalent comment
  (a plain code comment above the `sprintf()` call, matching the convention already used on the
  PHP side) for every placeholder string.
- [Risk] RTL: the admin bundle already declares an RTL stylesheet
  (`EnqueueScriptsAdmin.php:76`); the customer form's shadow-DOM stylesheet link has no RTL
  variant. → Out of scope for this change (a CSS/build concern, not a translation-wiring one) —
  noted here so it isn't lost, but not a task in this change's list.
