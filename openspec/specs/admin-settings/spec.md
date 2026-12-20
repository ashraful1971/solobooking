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

### Requirement: Owner is warned when paid services cannot take payment
When neither cash nor card is available while an active service requires payment, Settings ->
Payments SHALL show a warning and the setup status SHALL report `payments_blocked`, which adds the required "Choose a payment method" step to the setup hero (and the narrow warning when bookings exist).

#### Scenario: Cash switched off without Stripe
- **WHEN** cash is off, Stripe is not connected and a paid service is active
- **THEN** `GET /setup` `payments_blocked` and options `payments_blocked` flags are true and the warning is shown

#### Scenario: Payments step is conditional
- **WHEN** `payments_blocked` is false
- **THEN** the setup hero lists no payments step and only shows the cash/card status footer

### Requirement: Admin calendars and availability follow the site week start
Admin calendars and the Availability weekly rows SHALL start on the WordPress `start_of_week` day.

#### Scenario: Monday week start
- **WHEN** `start_of_week` is 1
- **THEN** Availability rows are listed Monday to Sunday

### Requirement: Time zone select shows the stored value
The Profile time zone select SHALL display the stored business timezone, including UTC and fixed offsets.

#### Scenario: Fixed offset
- **WHEN** the stored timezone is `+05:30`
- **THEN** the select shows "UTC+05:30"
