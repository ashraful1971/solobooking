# plugin-lifecycle Specification

## Purpose

TBD - created by archiving change laravel-style-core. Update Purpose after archive.

## Requirements

### Requirement: Uninstall removes plugin data
Deleting the plugin SHALL drop its tables and remove its options, transients and cron event
without booting the plugin.

#### Scenario: Plugin deleted
- **WHEN** `uninstall.php` runs
- **THEN** no `sb_` table remains, `sb_db_version`, `sb_slots_version` and
  `solo_booking_log_suffix` are deleted, `sb_*` transients are gone, other transients are kept,
  and the expiry cron event is unscheduled
