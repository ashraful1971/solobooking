## Why

Releases are built by hand: nothing guarantees the zip excludes dev packages and sources, that
the version is the same in all three places, that the POT matches the code, or that the plugin
passes WordPress.org's Plugin Check. CI also skips JS lint and the integration suite.

## What Changes

- `bin/build-release.sh` builds `dist/solo-booking-<version>.zip` from a temporary copy (production
  UI build, `composer install --no-dev`, `.distignore` honoured) and fails if dev files appear.
- `bin/check-version.sh` fails when the plugin header, `SOLO_BOOKING_VERSION` and readme `Stable tag`
  differ (and, on tag builds, when the tag differs).
- `bin/make-pot.sh` regenerates the POT from PHP and `ui/src` (including TS/TSX, which WP-CLI
  skips natively); `--check` fails on a stale POT.
- CI gains JS lint, a version check, an integration job (MySQL 8) and a Plugin Check job on the
  built zip. A tag workflow builds and attaches the zip to the GitHub release.
- `readme.txt` is brought to WP.org format (Screenshots, Upgrade Notice, FAQ, accurate Tested up to).

## Impact

- Affected spec: `release-compliance`. No runtime code changes.
