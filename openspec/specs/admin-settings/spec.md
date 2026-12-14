# admin-settings Specification

## Purpose

TBD - created by archiving change modernize-admin-panel. Update Purpose after archive.

## Requirements

### Requirement: Accept cash setting
Settings → Payments SHALL offer an "Accept cash (pay at appointment)" switch stored as option
`accept_cash` ('1' or '0'). When the option is unset the switch SHALL show as on.

#### Scenario: Turning cash off
- **WHEN** the owner switches cash off and saves
- **THEN** option `accept_cash` is saved as '0' and the switch stays off after reload

### Requirement: Settings naming
The admin SHALL refer to this area as "Settings" in route labels and page titles.

#### Scenario: Old menu link
- **WHEN** an owner opens the old `#/options` URL
- **THEN** they land on the Settings page
