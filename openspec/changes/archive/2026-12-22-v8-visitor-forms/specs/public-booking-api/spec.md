## ADDED Requirements

### Requirement: The booking response gives the customer what the confirmation needs
A successful `POST bookings/book` (201) SHALL return, in addition to `booking_id` and
`client_secret`, the booking's `status` (`approved` or `pending`), the customer's `manage_token`,
and the booked instants `start_utc` and `end_utc` as ISO 8601 UTC strings (`YYYY-MM-DDTHH:MM:SSZ`)
computed by the server from the business-local slot and the service duration. The returned token
SHALL equal the token used in the emails about the same booking. Error responses SHALL be
unchanged.

#### Scenario: Cash booking
- **WHEN** a visitor books a paid service with `payment_method` `cash`
- **THEN** the response is 201 with `status` `approved`, `client_secret` null, a non-empty `manage_token`, and `start_utc`/`end_utc` whose difference equals the service duration

#### Scenario: Card booking
- **WHEN** a visitor books with `payment_method` `stripe` and a payable amount above zero
- **THEN** the response has `status` `pending` and a `client_secret`

#### Scenario: Token matches the emailed link
- **WHEN** a booking is created and its confirmation email is captured
- **THEN** the `sb_manage` value in the email's manage link equals `manage_token` from the response, and `GET manage/{manage_token}` returns 200 for that booking

#### Scenario: DST-correct instants
- **WHEN** the business zone is `America/New_York` and a 60-minute slot `01:30:00-02:30:00` is booked on the autumn fall-back date
- **THEN** `start_utc` and `end_utc` are the instants the server stored (`start_utc` column), not a client-side computation

#### Scenario: Taken slot unchanged
- **WHEN** the slot is already taken
- **THEN** the response is 409 with no `manage_token` and no booking is created
