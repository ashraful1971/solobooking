# admin-responsive Specification

## Purpose

TBD - created by archiving change responsive-admin. Update Purpose after archive.

## Requirements

### Requirement: Admin screens fit phone widths
Every admin screen SHALL fit the viewport without horizontal page scroll at widths of 390px and above, and interactive controls SHALL be at least 40px tall at 782px and below.

#### Scenario: Availability on a phone
- **WHEN** the owner opens Settings > Availability at 390px
- **THEN** the page and plugin root are no wider than the viewport and each day's hours stack under the day label

#### Scenario: Bookings on a phone
- **WHEN** the owner opens Bookings at 390px
- **THEN** each booking is a card showing client, service, date and time, amount, status and an edit control that opens the booking drawer

### Requirement: Drawers are full-width sheets on mobile
Side drawers SHALL span the full viewport width at 782px and below.

#### Scenario: New booking drawer
- **WHEN** the owner taps New Booking at 390px
- **THEN** the drawer is as wide as the viewport
