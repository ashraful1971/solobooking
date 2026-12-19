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
