## Why

C1–C11 replaced the whole admin and the visitor form, added columns and settings, and left a list of
deferred items (docs/redesign/C12-FOLLOWUPS.md). The plugin still says 1.0.0, so existing 1.0.0 sites
would never run the new migrations (`Application::maybe_upgrade` compares `sb_db_version` with
`SOLO_BOOKING_VERSION`), the POT is stale, and the WordPress.org listing shows the old UI. This is
the final change of the Coast V8 roadmap (C12): make the branch releasable and prove it.

## What Changes

- **Version 1.1.0** in the plugin header, `SOLO_BOOKING_VERSION`, readme Stable tag,
  `ui/package.json` (+ lock) and the block's `block.json`; `bin/check-version.sh` checks all of them.
- **Upgrade proof** from the `feat/redesign` 1.0.0 schema with data: `tile_color`,
  `paid_at` / `refunded_amount` / net `paid_amount` back-fills, every row intact.
- **POT** regenerated; text-domain audit of all new PHP/TS strings.
- **Follow-ups**: delete `legacy.css` and `--sb-*` aliases; subset fonts; delete unused components,
  hooks, dependencies and query-builder methods; one reader of weekly hours and schedule exceptions
  for `SlotService` and `BusinessHours`; accept only supported (2-decimal) currencies; phone page
  header offset; stop writing `window.soloBooking.currency`; fix the toast axe violation.
- **Automated QA** replacing the deferred manual passes: reduced motion, pseudo-locale (long
  strings), RTL, 200% zoom, folded WP menu, business zone ≠ browser zone, classic theme, axe on
  every screen.
- **Release**: uninstall verified, release zip installed/upgraded/uninstalled on a clean WP, Plugin
  Check 0 errors; readme changelog, upgrade notice, FAQ and new WP.org screenshots.
- **Docs**: CLAUDE.md brought up to date, `docs/redesign/RESUME.md` deleted (CONTRACTS.md and
  V8-ROADMAP.md stay as history).
- **Final gate**: every suite, visual compare and axe across all screens, bundle size report,
  PHP 7.4 lint, independent review of the whole diff against `feat/redesign`.

## C12-FOLLOWUPS coverage

| Follow-up | Outcome (design) |
|---|---|
| Delete `legacy.css` / `--sb-*` aliases | Done (D4) |
| Subset fonts | Done (D5) |
| `popover.tsx`, `useAnimatedClose` | Removed if still unused, with `calendar.tsx` (D6) |
| Unused query-builder methods | Removed (D6) |
| SlotService vs BusinessHours | Unified data source, same slots (D7) |
| Zero-decimal currencies | Not supported; blocked server-side (D8). Full support deferred |
| Header ~14–20 px low at ≤782px | Fixed (D9) |
| Container queries vs viewport for folded menu | Deferred; folded layouts tested (D10) |
| Version bump + POT | Done (D1, D3) |
| Reduced-motion + pseudo-locale pass | Automated (D11) |
| 200% zoom, RTL, German, business TZ ≠ browser TZ | Automated; real German translation not verified (D11) |
| Clients list at 16k clients | Deferred, documented (D12) |
| Live Stripe check | Deferred to the owner: no test keys (D13) |
| `window.soloBooking.currency` mutation (C9) | Done (D14) |
| Radix toast axe violation (C7) | Fixed (D15) |

Also carried: C10's Stripe card e2e (deferred, D13), classic theme + German strings (D11) and code
review (tasks 7.x); C6 bookings index `EXPLAIN` (deferred, D12); unrun review/zip tasks of C3, C4,
C8 (covered by the final review and release tasks).

## Non-goals

- New features, visual redesign, or schema changes beyond the existing C5/C8 migrations.
- Zero-decimal or three-decimal currency support; Google Calendar sync; customer self-reschedule.
- Shipping a German translation; publishing to WordPress.org, tagging or merging to the main branch.
- Performance work on the clients list or bookings indexes.

## V8 reference implemented

No new screens. The final sweep compares against every PNG and concept page in
`design-concepts/coast-v8/` already mapped in `tests/visual/pairs.ts`; D9 targets the phone header of
`setup-mobile.png` and the concept pages at 390 px.

## Depends on

C1–C11 merged into `feat/coast-v8` **and archived**, including C10 `v8-visitor-forms`.

## Impact

- **PHP**: `solo-booking.php` (version); `BusinessHours`, `SlotService` (shared hour sources);
  `OptionService` (currency validation); `Core/QueryBuilder` (two methods removed).
- **UI**: `design-system/` (legacy.css removed, header offset, subset fonts), `components/`,
  `hooks/`, `lib/`, `features/settings/api.ts`, toast wrapper, `package.json` dependencies.
- **Tests**: integration (upgrade, slot characterisation, currency, uninstall), Jest, new
  Playwright QA specs, axe on all screens, visual baselines.
- **Migrations / uninstall**: no new migration; `uninstall.php` expected unchanged (verified).
- **Release files**: `readme.txt`, `languages/solo-booking.pot`, `.wordpress-org/*`, `bin/*`,
  `.distignore`, `CLAUDE.md`, `README.md`.
