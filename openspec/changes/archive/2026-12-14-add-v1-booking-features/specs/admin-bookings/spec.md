## ADDED Requirements

### Requirement: Admins can create bookings for any offered slot
`POST /bookings` SHALL accept `booking_type_id`, `name`, `email`, `phone`, optional `message`,
`date`, `start_time` (`H:i`), `payment_status` (`unpaid` or `paid`) and `notify_customer`, and
SHALL apply the same slot validation as the public form, including buffers and conflicts. The new
booking SHALL be approved. Paid SHALL record a completed cash payment and set `paid_amount`;
unpaid SHALL record a pending payment when a deposit is due. The customer SHALL be emailed only when
`notify_customer` is set.

#### Scenario: Slot not offered
- **WHEN** the admin picks a time the business does not offer
- **THEN** the response is 422 and nothing is created

### Requirement: Admins can mark a pending payment as paid
`POST /bookings/{id}/mark_paid` SHALL complete a pending non-card payment, set the booking's
`paid_amount` to the payment amount and fire `solo_booking/booking_paid`; it SHALL respond 422 when
there is no pending payment, the payment is a card payment, or the booking is finished.

#### Scenario: Second attempt
- **WHEN** a booking already marked paid is marked again
- **THEN** the response is 422 and no second event fires

### Requirement: Bookings carry their payment
Booking responses SHALL include `payment` as `{id, method, status, amount}` or null.

#### Scenario: List and detail
- **WHEN** bookings are listed or fetched
- **THEN** each includes its payment without extra requests

### Requirement: Admin slot lookup is not rate limited
`GET /admin/slots?booking_type_id=&month=YYYY-MM` SHALL return a month of slots in the public
shape, for admins only. Users with `manage_options` SHALL bypass public rate limits.

#### Scenario: Busy admin
- **WHEN** an admin loads many months in a minute
- **THEN** no request is answered 429

### Requirement: Setup status
`GET /dashboard` SHALL include `setup` with `has_service`, `has_availability`, `has_booking_page`,
`booking_page_url` and `payments_ready`. `POST /setup/booking_page` SHALL create, or return, one
published page titled "Book an appointment" containing the shortcode.

#### Scenario: Repeated page creation
- **WHEN** the endpoint is called twice
- **THEN** one page exists and both calls return its URLs
