# Spec Delta

## ADDED Requirements

### Requirement: Balance is recorded from the booking dialog
The booking dialog SHALL offer Record balance only when `balance_due` is above 0, confirm it in the same dialog with Back as the other actions, and label the payment from the amount paid and the balance due.

#### Scenario: Record balance
- **WHEN** the owner opens a $120 booking whose $30 deposit is paid, chooses Record balance, sees the amount "$90" in the confirmation and confirms
- **THEN** `POST bookings/{id}/balance` is called once, the toast reads "Balance recorded", Payment reads "$120 · Paid" and Remaining balance and Record balance are gone

#### Scenario: Balance recorded elsewhere
- **WHEN** Record balance is confirmed and the server answers 422
- **THEN** the dialog stays open on the confirmation with the server message as an alert

### Requirement: Bookings record how they were made and cancelled
A booking SHALL store whether it came from the booking form or from the owner. When it becomes cancelled it SHALL store the UTC time and whether the owner or the client cancelled it, and SHALL clear both if it is confirmed again. The booking dialog SHALL show them.

#### Scenario: Client cancels online
- **WHEN** a client cancels a booking through the manage link
- **THEN** the dialog shows when it was cancelled and that the client did it

#### Scenario: Owner cancels by editing
- **WHEN** the owner sets a booking's status to cancelled while editing it
- **THEN** it is stored as cancelled by the owner

#### Scenario: Booked by the owner
- **WHEN** the owner adds a booking in the admin
- **THEN** the dialog shows that the owner added it, and on which date

### Requirement: Slot checks stay fast as history grows
Checking whether a time is free SHALL read only bookings that end after the checked start, less the longest buffer, however many past bookings exist.

#### Scenario: Large history
- **WHEN** 10,000 past bookings exist and a time next week is checked
- **THEN** the query plan uses an index on status and end time and does not scan the table

## MODIFIED Requirements

### Requirement: Bookings with a recorded payment are not deletable
Deleting a booking for which money was received, refunded or not, SHALL fail with 422 and the message "This booking has
a recorded payment. Cancel it instead to keep your payment records accurate." Card payments made
in Stripe's test mode do not count as money. Other deletions SHALL remove the booking and all its
payments in one transaction. Booking responses SHALL carry `can_delete`, and the UI SHALL not offer
Delete when it is false.

#### Scenario: Paid booking
- **WHEN** the owner opens a booking with a completed payment
- **THEN** no Delete action is shown

#### Scenario: Refunded booking
- **WHEN** the owner deletes a booking whose only payment was received and then refunded in full
- **THEN** the response is 422 and the booking and its payment remain

#### Scenario: Paid with a test card
- **WHEN** the owner deletes a booking whose only payment was completed in Stripe's test mode
- **THEN** the booking and the payment are removed and no longer count in any total

### Requirement: Booking dialog
Opening a booking SHALL show a centred "Booking details" dialog with client, status, a ticket
(service, date, time range), price, payment, method, remaining balance and notes. Cancel booking and
Edit booking SHALL be offered while it holds its slot, Delete only when `can_delete` is true, Mark
as paid only for a pending cash payment while it holds its slot. Cancel, Delete and Mark as paid
confirm in the same dialog with Back. There is no Confirm booking action.

#### Scenario: Remaining balance
- **WHEN** the owner opens a booking whose $30 deposit on a $120 service is paid
- **THEN** Payment reads "$30 · Deposit paid" and Remaining balance reads "$90"

#### Scenario: Pending cash deposit
- **WHEN** the owner opens an approved booking with a pending $30 cash deposit on a $120 service
- **THEN** Payment reads "$30 · Deposit unpaid", Method "Cash", and Edit booking and Mark as paid are shown with Mark as paid primary

#### Scenario: Card checkout in flight
- **WHEN** the owner opens a pending booking with a pending card payment
- **THEN** Edit booking is the primary action and Mark as paid and Confirm booking are absent

#### Scenario: Cancel with confirmation
- **WHEN** the owner chooses Cancel booking, sees "Cancel booking?" and confirms
- **THEN** `PATCH bookings/{id}/cancel` is called, the dialog closes, the toast reads "Booking cancelled", and the list, counts and week panel refresh

#### Scenario: Back from a confirmation
- **WHEN** the owner chooses Delete then Back
- **THEN** the details view returns with focus on Delete

#### Scenario: Action fails
- **WHEN** Mark as paid is confirmed and the server answers 422
- **THEN** the dialog stays open on the confirmation, shows the server message as an alert and re-enables Mark as paid

#### Scenario: Escape returns focus
- **WHEN** the owner opens a booking from a row and presses Escape
- **THEN** the dialog closes and focus returns to that row
