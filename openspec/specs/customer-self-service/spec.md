# customer-self-service Specification

## Purpose

TBD - created by archiving change add-v1-booking-features. Update Purpose after archive.

## Requirements

### Requirement: Each booking has an unguessable manage link
Every booking SHALL have a manage link made from a random per-booking secret and the site salt,
compared in constant time. The secret SHALL NOT appear in any API response. The token SHALL only
be disclosed in emails to the customer and in the `POST bookings/book` response to the request
that created the booking; obtaining it there SHALL NOT replace the stored secret.

#### Scenario: Unknown or tampered token
- **WHEN** a manage or cancel request carries an unknown, malformed or altered token
- **THEN** the response is 404 and no booking changes

#### Scenario: Token never exposed elsewhere
- **WHEN** an admin lists or reads bookings, or a visitor reads slots or services
- **THEN** no response contains `manage_seed` or a manage token

#### Scenario: Book response does not rotate the secret
- **WHEN** a booking's confirmation email has been sent and the book response is returned for the same booking
- **THEN** the link in the email still opens the booking

### Requirement: Customers can view their booking
`GET /manage/{token}` SHALL return the booking's id, service name, local start and end, business
and customer timezones, status, whether it can be cancelled, the cancellation cutoff hours, the
business name and email, the booking price `amount` and `paid_amount` in integer minor units, and
the `payment_method` of its payment (`cash`, `stripe`, or null when nothing was due).

#### Scenario: Valid token
- **WHEN** the customer opens their manage link
- **THEN** the booking summary is returned with `can_cancel` reflecting status, cutoff and the owner's switch

#### Scenario: Payment fields
- **WHEN** the token belongs to a 12000-cent service booked with cash and nothing collected yet
- **THEN** the response has `amount` 12000, `paid_amount` 0 and `payment_method` `cash`

#### Scenario: Free booking
- **WHEN** the token belongs to a free service booking
- **THEN** `amount` is 0 and `payment_method` is null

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
