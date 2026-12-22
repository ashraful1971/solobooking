# release-compliance Specification

## Purpose
Defines the WordPress.org listing requirements the plugin's `readme.txt` must satisfy before
submission, covering third-party service disclosure and accurate compatibility metadata.

## Requirements

### Requirement: Third-party services are disclosed in the readme
`readme.txt` SHALL disclose any external service the plugin connects to, naming the service,
what data is sent to it and why, and linking its terms of service and privacy policy.

#### Scenario: Stripe disclosure present
- **WHEN** `readme.txt` is reviewed
- **THEN** it contains a statement naming Stripe as the payment processor used for card
  payments, describing that payment and billing data is sent to Stripe to process a charge
- **AND** it links to Stripe's Terms of Service and Privacy Policy

### Requirement: Tested up to declares an actually-released WordPress version
`readme.txt`'s `Tested up to:` field SHALL name a WordPress version that has actually been
released as of submission time.

#### Scenario: Tested up to is accurate at submission time
- **WHEN** the plugin is submitted to WordPress.org
- **THEN** the `Tested up to:` value in `readme.txt` matches a WordPress version already
  publicly released

### Requirement: Version is consistent across the plugin
The plugin header `Version`, the `SOLO_BOOKING_VERSION` constant, `readme.txt` `Stable tag`, the `version` in `ui/package.json` and the `version` in the booking-form `block.json` SHALL be identical, and a release tag SHALL equal that version.

#### Scenario: Versions differ
- **WHEN** `bin/check-version.sh` runs and any of the five values differs or is missing
- **THEN** it exits non-zero

#### Scenario: Tag differs from plugin version
- **WHEN** it runs for tag `vX.Y.Z` and the plugin version is not `X.Y.Z`
- **THEN** it exits non-zero

### Requirement: Release zip contains only the production payload
`bin/build-release.sh` SHALL produce `dist/solo-booking-<version>.zip` with a single top-level `solo-booking/` folder containing `build/` and a runtime-only `vendor/`, and SHALL fail if the zip contains dev packages, `ui/`, `tests/`, `openspec/` or `node_modules`.

#### Scenario: Clean build
- **WHEN** the script runs on a clean checkout
- **THEN** the zip contains `vendor/autoload.php` and `build/*.js`, and no dev packages or sources

#### Scenario: Plugin boots from the zip
- **WHEN** the zip is installed into a fresh WordPress and activated
- **THEN** activation succeeds and the plugin's tables are created

### Requirement: Translation template is fresh
`languages/solo-booking.pot` SHALL contain every translatable string from PHP and `ui/src` (JS and TS), and release builds SHALL fail when it is stale.

#### Scenario: Stale POT
- **WHEN** `bin/make-pot.sh --check` finds a difference from a regenerated POT (ignoring the timestamp)
- **THEN** it exits non-zero

### Requirement: Release passes Plugin Check
CI SHALL run the WordPress Plugin Check against the built release package, and the release package SHALL produce no Plugin Check errors.

#### Scenario: Pull request
- **WHEN** CI runs
- **THEN** a `plugin-check` job builds the zip and runs `wordpress/plugin-check-action` on it

#### Scenario: Errors reported
- **WHEN** Plugin Check reports an error for the release package
- **THEN** the job fails

### Requirement: Bundled fonts are licensed and credited
Every font file shipped in the release SHALL be accompanied by its licence text in the package and
credited (name, licence, source) in `readme.txt`, and SHALL be licensed under a GPL-compatible
licence.

#### Scenario: Release zip contains font licences
- **WHEN** the release zip is built
- **THEN** each shipped `.woff2` has a matching licence file next to it and `readme.txt` lists Inter, Literata and Cardo with "SIL Open Font License 1.1" and their source URLs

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
