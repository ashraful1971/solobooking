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

### Requirement: The schema is created without activation
When the stored `sb_db_version` differs from the plugin version, the next request SHALL run the migrations once and store the version only when all of them succeed. Each table SHALL be created complete by its own `Create*` migration, and running the migrations again SHALL change nothing.

#### Scenario: First request
- **WHEN** no plugin table exists and a request is made
- **THEN** all five InnoDB tables exist with their indexes and the bookings foreign keys, and `sb_db_version` equals the plugin version

#### Scenario: Second request
- **WHEN** another request is made
- **THEN** no migration runs

#### Scenario: Migration fails
- **WHEN** a migration throws
- **THEN** the error is logged, no new version is stored and the site keeps serving requests
