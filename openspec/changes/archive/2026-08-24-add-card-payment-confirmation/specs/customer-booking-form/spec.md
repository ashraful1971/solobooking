## Purpose

Defines the observable presentation and usability contract for the public customer-facing
booking form rendered by the `[solo-booking]` shortcode, covering what a customer sees after a
successful booking.

## ADDED Requirements

### Requirement: Every successful booking ends on a confirmation screen
Regardless of payment method (cash, free, or card), a successfully completed booking SHALL
result in the customer seeing a confirmation screen, not the original booking form.

#### Scenario: Cash or free booking confirmation
- **WHEN** a customer completes a booking with cash as the payment method, or with no payment
  required
- **THEN** the customer sees a confirmation screen and no longer sees the original booking form

#### Scenario: Card booking confirmation
- **WHEN** a customer completes a booking by successfully submitting a card payment
- **THEN** the customer sees the same confirmation screen shown for cash/free bookings, and no
  longer sees the original booking form or the payment drawer

### Requirement: The confirmation screen shows what was booked
The confirmation screen SHALL show, at minimum, the service name and the booked date and time.

#### Scenario: Confirmation includes date and time
- **WHEN** the confirmation screen is shown after any successful booking
- **THEN** it displays the service name, the booked date, and the booked time
