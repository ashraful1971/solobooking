# plugin-lifecycle Specification

## Purpose

TBD - created by archiving change laravel-style-core. Update Purpose after archive.

## Requirements

### Requirement: Uninstall removes plugin data
Deleting the plugin SHALL drop its tables and remove its options, transients, cron event and the
layout-preferences user meta of every user without booting the plugin.

#### Scenario: Plugin deleted
- **WHEN** `uninstall.php` runs
- **THEN** no `sb_` table remains, `sb_db_version`, `sb_migrations`, `sb_slots_version` and
  `solo_booking_log_suffix` are deleted, `sb_*` transients are gone, other transients are kept,
  the expiry cron event is unscheduled, and no user has `sb_layout_preferences` meta

### Requirement: Uninstall removes the log directory
Uninstall SHALL delete the files and directory `solo-booking/` under the uploads directory and nothing else there.

#### Scenario: Other upload folders
- **WHEN** the plugin is uninstalled
- **THEN** `uploads/solo-booking` is gone and sibling folders remain

### Requirement: The schema is created without activation
When the stored `sb_db_version` differs from the plugin version, the next request SHALL run the migrations that have not run on the site, in order, record each one when it succeeds, and store the version only when all of them succeed. Each table SHALL be created complete by its own `Create*` migration. A migration that is recorded SHALL NOT run again.

#### Scenario: First request
- **WHEN** no plugin table exists and a request is made
- **THEN** all five InnoDB tables exist with their indexes and foreign keys, and `sb_db_version` equals the plugin version

#### Scenario: Second request
- **WHEN** another request is made
- **THEN** no migration runs

#### Scenario: Migration fails
- **WHEN** a migration throws
- **THEN** the error is logged, no new version is stored and the site keeps serving requests

#### Scenario: Update with a new migration
- **WHEN** an updated plugin version contains one migration that has not run on the site
- **THEN** only that migration runs, and the new version is stored

#### Scenario: The database refuses a change
- **WHEN** a statement of a migration fails
- **THEN** the error is logged, earlier migrations stay recorded, that one is not, and the next request tries it again

#### Scenario: Interrupted migration
- **WHEN** a migration stopped after part of its changes and runs again
- **THEN** it skips what is already done and finishes the rest

### Requirement: Sites can share a database
Every database object name the plugin creates SHALL include the site's table prefix, so several WordPress sites can use one database.

#### Scenario: Second site
- **WHEN** the plugin is installed on two sites with different table prefixes in one database
- **THEN** both have all tables, indexes and foreign keys, and uninstalling one leaves the other complete

### Requirement: Missing foreign key rights do not stop the plugin
When the database user may not create foreign keys, installation SHALL finish, log the problem and leave the plugin working.

#### Scenario: Restricted host
- **WHEN** adding a foreign key is refused during installation
- **THEN** the tables exist, the version is stored, the problem is in the log, and bookings can be made and deleted
