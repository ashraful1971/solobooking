## ADDED Requirements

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
