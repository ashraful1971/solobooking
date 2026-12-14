## ADDED Requirements

### Requirement: Consistent loading, error and empty states
Every admin screen that loads server data SHALL show a skeleton while loading, a plain-language
error with a retry action if the request fails, and a helpful empty state when there is nothing
to show.

#### Scenario: Request fails
- **WHEN** the bookings request fails
- **THEN** the list area shows an error message with a "Try again" button that re-runs the request

#### Scenario: No matching bookings
- **WHEN** a filter or search matches no bookings
- **THEN** the list shows an empty state suggesting a different filter or search

### Requirement: Changes refresh dependent data
After a booking is edited, cancelled or deleted, the bookings list, status counts, dashboard,
payments list and cached slot availability SHALL refresh without a page reload.

#### Scenario: Cancelling a booking
- **WHEN** an owner cancels a booking from the drawer
- **THEN** the drawer closes and the list and tab counts reflect the new status

### Requirement: Locale-aware formatting
Dates, times and money in the admin SHALL be formatted with the site locale and the configured
currency rather than fixed English patterns.

#### Scenario: Non-English site locale
- **WHEN** the site language is German
- **THEN** booking dates, times and amounts use German formatting
