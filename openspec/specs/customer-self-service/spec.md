# customer-self-service Specification

## Purpose

TBD - created by archiving change add-v1-booking-features. Update Purpose after archive.

## Requirements

### Requirement: Each booking has an unguessable manage link
Every booking SHALL have a manage link made from a random per-booking secret and the site salt,
compared in constant time. The secret SHALL NOT appear in any API response, and the token SHALL
only be disclosed in emails to the customer.

#### Scenario: Unknown or tampered token
- **WHEN** a manage or cancel request carries an unknown, malformed or altered token
- **THEN** the response is 404 and no booking changes

### Requirement: Customers can view their booking
`GET /manage/{token}` SHALL return the booking's id, service name, local start and end, business
and customer timezones, status, whether it can be cancelled, the cancellation cutoff hours and
the business name and email.

#### Scenario: Valid token
- **WHEN** the customer opens their manage link
- **THEN** the booking summary is returned with `can_cancel` reflecting status, cutoff and the owner's switch

### Requirement: Customers can cancel within the owner's rules
`POST /manage/{token}/cancel` SHALL cancel an approved or pending booking that starts more than
`cancel_cutoff_hours` away while `allow_customer_cancel` is on; otherwise it SHALL respond 422
with a translated message. A cutoff of 0 allows cancelling any time before the start. A cancelled
booking SHALL free its time slot immediately and fire `solo_booking/booking_cancelled_by_customer`.

#### Scenario: Cancel in time
- **WHEN** the customer cancels before the cutoff
- **THEN** the booking is cancelled, the slot is offered again, and the owner and customer are emailed

#### Scenario: Too late or switched off
- **WHEN** the start is inside the cutoff, or customer cancellation is off
- **THEN** the response is 422 and the booking is unchanged

### Requirement: The manage link points at the booking page
The link SHALL be the booking page URL plus `?sb_manage=<token>`. The page SHALL be recorded when
the shortcode renders on a published singular page, falling back to the home URL.

#### Scenario: No booking page
- **WHEN** no booking page is known
- **THEN** the link uses the site home URL
