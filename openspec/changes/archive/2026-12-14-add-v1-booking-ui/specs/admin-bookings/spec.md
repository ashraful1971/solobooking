## ADDED Requirements

### Requirement: Owners can add a booking
A New Booking drawer (Dashboard and Bookings) SHALL collect service, date and slot (from `admin/slots`),
client name, email, phone, optional notes, paid or not paid (only when a payment is due) and whether to
email the client, validating inline before posting `bookings`.

#### Scenario: Slot conflict
- **WHEN** the server rejects the slot
- **THEN** its message is shown, slots are refetched and the drawer stays open

### Requirement: Payment status and Mark as paid
The booking drawer SHALL show the payment status (Paid, Unpaid, Refunded, Failed, No payment due) with
method and amount, and a Mark as paid action while a payment is pending, which refreshes the drawer.

#### Scenario: Mark as paid
- **WHEN** the owner clicks Mark as paid on an unpaid booking
- **THEN** the drawer shows Paid and the button disappears

### Requirement: Admin does not use public endpoints
Admin screens SHALL read services from `booking_types` and slots from `admin/slots`.

#### Scenario: Slot request
- **WHEN** the New Booking drawer loads a month
- **THEN** it calls `admin/slots?booking_type_id=&month=YYYY-MM`
