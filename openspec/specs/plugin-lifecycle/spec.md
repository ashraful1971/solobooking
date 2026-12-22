# plugin-lifecycle Specification

## Purpose

TBD - created by archiving change laravel-style-core. Update Purpose after archive.

## Requirements

### Requirement: Uninstall removes plugin data
Deleting the plugin SHALL drop its tables and remove its options, transients, cron event and the
layout-preferences user meta of every user without booting the plugin.

#### Scenario: Plugin deleted
- **WHEN** `uninstall.php` runs
- **THEN** no `sb_` table remains, `sb_db_version`, `sb_slots_version` and
  `solo_booking_log_suffix` are deleted, `sb_*` transients are gone, other transients are kept,
  the expiry cron event is unscheduled, and no user has `sb_layout_preferences` meta

### Requirement: Uninstall removes the log directory
Uninstall SHALL delete the files and directory `solo-booking/` under the uploads directory and nothing else there.

#### Scenario: Other upload folders
- **WHEN** the plugin is uninstalled
- **THEN** `uploads/solo-booking` is gone and sibling folders remain

### Requirement: Upgrading from 1.0.0 migrates data without activation
After the plugin files of a 1.0.0 site are replaced, the next request SHALL run the migrations once, back-fill the new columns, keep every existing row, and store the new version only when all migrations succeed.

#### Scenario: Upgrade with data
- **WHEN** a 1.0.0 database with services, bookings, a completed card payment, a paid cash payment, a partially refunded and a fully refunded payment, settings and schedule exceptions is upgraded
- **THEN** every service has a `tile_color`, received payments have `paid_at`, `refunded_amount` reflects each refund, `bookings.paid_amount` is net of refunds (0 after a full refund)
- **AND** row counts and all other column values are unchanged, and `sb_db_version` equals the new version

#### Scenario: Second request
- **WHEN** another request is made after the upgrade
- **THEN** no migration runs and no data changes

#### Scenario: Migration fails
- **WHEN** a migration throws during the upgrade
- **THEN** the error is logged, the stored version stays `1.0.0` and the site keeps serving requests
