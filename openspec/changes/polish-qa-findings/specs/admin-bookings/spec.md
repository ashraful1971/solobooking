## ADDED Requirements

### Requirement: Approved bookings are labelled Confirmed
Every user-facing label for status `approved` SHALL read "Confirmed", including emails.

#### Scenario: Status badge
- **WHEN** a booking is approved
- **THEN** its badge, drawer and emails read "Confirmed"


### Requirement: Search matches customer contact details
Booking search SHALL match customer name, email, phone and service name.

#### Scenario: Email search
- **WHEN** the owner searches a customer's email
- **THEN** that customer's bookings are listed


### Requirement: Bookings with a recorded payment are not deletable
Deleting a booking whose payment is completed SHALL fail with 422 and the message "This booking has
a recorded payment. Cancel it instead to keep your payment records accurate." Other deletions SHALL
remove the booking's payment row in the same transaction. The UI SHALL disable Delete and show that message.

#### Scenario: Paid booking
- **WHEN** the owner opens a booking with a completed payment
- **THEN** Delete is disabled with the explanation
