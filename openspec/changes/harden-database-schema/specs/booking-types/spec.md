# Spec Delta

## ADDED Requirements

### Requirement: Bookings keep the name of the booked service
A booking SHALL store the service's name when it is made, and that name SHALL be shown for the booking in every admin screen, email, export, privacy export and on the manage page, and be matched by search.

#### Scenario: Service renamed
- **WHEN** "Massage" is booked and the service is then renamed "Deep tissue massage"
- **THEN** the existing booking still reads "Massage", is found by searching "Massage", and new bookings read "Deep tissue massage"
