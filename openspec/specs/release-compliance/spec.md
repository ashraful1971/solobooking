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
The plugin header `Version`, the `SOLO_BOOKING_VERSION` constant and `readme.txt` `Stable tag` SHALL be identical, and a release tag SHALL equal that version.

#### Scenario: Versions differ
- **WHEN** `bin/check-version.sh` runs and any of the three values differs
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
CI SHALL run the WordPress Plugin Check against the built release package.

#### Scenario: Pull request
- **WHEN** CI runs
- **THEN** a `plugin-check` job builds the zip and runs `wordpress/plugin-check-action` on it

### Requirement: Bundled fonts are licensed and credited
Every font file shipped in the release SHALL be accompanied by its licence text in the package and
credited (name, licence, source) in `readme.txt`, and SHALL be licensed under a GPL-compatible
licence.

#### Scenario: Release zip contains font licences
- **WHEN** the release zip is built
- **THEN** each shipped `.woff2` has a matching licence file next to it and `readme.txt` lists Inter, Literata and Cardo with "SIL Open Font License 1.1" and their source URLs
