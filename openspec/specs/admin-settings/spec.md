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

### Requirement: Self-service notification settings
Settings > Notifications SHALL offer reminder timing (Off/1/2/12/24/48 hours), a switch to allow
clients to cancel and, when on, the cancellation cut-off.

#### Scenario: Cancelling off
- **WHEN** the switch is off
- **THEN** the cut-off field is hidden

### Requirement: Product vocabulary
User-facing text SHALL call booking types "Services"; code, routes and tables keep the booking_type name.

#### Scenario: Services heading
- **WHEN** the owner opens the menu
- **THEN** the screen is called Services, not Booking Types
