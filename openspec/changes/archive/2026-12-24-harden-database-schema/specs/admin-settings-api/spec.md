# Spec Delta

## ADDED Requirements

### Requirement: Changing the timezone keeps the calendar correct
Saving a different `business_timezone` SHALL, in one step, keep the instant of every booking that has not ended and update its local time and zone, and keep the local date and hours of time off and custom hours that have not ended. Bookings and time off that have ended SHALL NOT change.

#### Scenario: Upcoming booking
- **WHEN** a booking is at 15:00 in New York and the timezone is changed to Los Angeles
- **THEN** its UTC time is unchanged, its local time is 12:00, and the slot picker does not offer 12:00

#### Scenario: Day off
- **WHEN** 25 December is a day off in New York and the timezone is changed to Los Angeles
- **THEN** the whole of 25 December in Los Angeles is off, and no other day

#### Scenario: Past booking
- **WHEN** the timezone is changed after a booking has ended
- **THEN** that booking keeps its local time and zone

#### Scenario: The update fails
- **WHEN** updating the bookings fails
- **THEN** the timezone setting and all bookings stay as they were and the request reports an error
