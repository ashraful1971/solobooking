## MODIFIED Requirements

### Requirement: Version is consistent across the plugin
The plugin header `Version`, the `SOLO_BOOKING_VERSION` constant, `readme.txt` `Stable tag`, the `version` in `ui/package.json` and the `version` in the booking-form `block.json` SHALL be identical, and a release tag SHALL equal that version.

#### Scenario: Versions differ
- **WHEN** `bin/check-version.sh` runs and any of the five values differs or is missing
- **THEN** it exits non-zero

#### Scenario: Tag differs from plugin version
- **WHEN** it runs for tag `vX.Y.Z` and the plugin version is not `X.Y.Z`
- **THEN** it exits non-zero

### Requirement: Release passes Plugin Check
CI SHALL run the WordPress Plugin Check against the built release package, and the release package SHALL produce no Plugin Check errors.

#### Scenario: Pull request
- **WHEN** CI runs
- **THEN** a `plugin-check` job builds the zip and runs `wordpress/plugin-check-action` on it

#### Scenario: Errors reported
- **WHEN** Plugin Check reports an error for the release package
- **THEN** the job fails

## ADDED Requirements

### Requirement: Release zip installs, upgrades and uninstalls cleanly
The release zip SHALL install and activate on a clean WordPress, replace a 1.0.0 installation in place, and uninstall leaving no plugin data.

#### Scenario: Install and uninstall on a clean site
- **WHEN** the zip is installed, activated, used, then deactivated and deleted
- **THEN** no PHP error or warning from the plugin is logged, and no `sb_` table, `sb_*` option, user meta, transient, cron event or `uploads/solo-booking` remains

#### Scenario: Replace 1.0.0 in place
- **WHEN** a site running 1.0.0 with data installs the new zip over it
- **THEN** the admin and booking page load and the stored data version equals the new version

### Requirement: Readme documents the release
`readme.txt` SHALL have a changelog and upgrade notice for the released version and FAQ answers for choosing a form design (site setting, block and shortcode `design` attribute) and for setting up Stripe (keys, webhook URL and events).

#### Scenario: Readme reviewed
- **WHEN** `readme.txt` is checked for the released version
- **THEN** it contains that version under Changelog and Upgrade Notice, the `[solo-booking design="…"]` usage with `coast`, `bloom` and `tempo`, and Stripe setup steps naming `payment_intent.succeeded` and `charge.refunded`

### Requirement: Listing screenshots show the shipped screens
The `.wordpress-org` screenshots SHALL be captured from the released UI with fictitious data and SHALL match the readme's numbered list.

#### Scenario: Screenshot set
- **WHEN** the screenshot files are compared with the readme Screenshots section
- **THEN** each numbered caption has exactly one `screenshot-N.png` and no extra file exists
