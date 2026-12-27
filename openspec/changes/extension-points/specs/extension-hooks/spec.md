# Spec Delta

## Purpose

Defines the fixed set of PHP filters and actions through which add-ons change or react to core data
(REST output, offered slots, booking amount, emails and exports), with stable names and arguments.

## ADDED Requirements

### Requirement: Hook names are stable and namespaced
Every action and filter the plugin fires SHALL be named `solo_booking/<thing>` and listed in `docs/EXTENDING.md` with its arguments and return value. The existing lifecycle actions (`booking_created`, `booking_paid`, `booking_rescheduled`, `booking_cancelled`, `booking_cancelled_by_customer`, `payment_completed`, `payment_conflict`, `payment_disputed`, `reminder_sent`) SHALL keep their names and arguments.

#### Scenario: Lifecycle action unchanged
- **WHEN** a visitor books
- **THEN** `solo_booking/booking_created` fires with the booking and whether it awaits a card payment, as before

#### Scenario: Every fired hook is documented
- **WHEN** the plugin's source is scanned for fired actions and filters
- **THEN** every name starts with `solo_booking/` and appears in `docs/EXTENDING.md`

### Requirement: REST resources can be changed
Before any REST resource is sent, the plugin SHALL pass its array through the filter `solo_booking/resource/<name>`, where `<name>` is the resource in snake_case (`booking`, `booking_type`, `client`, `payment`, …). The filter receives the array and the underlying model or value. It applies in single responses, lists and pages alike.

#### Scenario: Field added to bookings
- **WHEN** an add-on filters `solo_booking/resource/booking` to add `zoom_url`
- **THEN** `GET bookings`, `GET bookings/{id}` and the booking inside a dashboard response all include `zoom_url`

#### Scenario: No filter
- **WHEN** nothing is hooked
- **THEN** every response is byte-for-byte what it was before this change

### Requirement: Offered slots can be changed
The plugin SHALL pass each month's generated slots for a service through the filter `solo_booking/slots`, with the service, year and month. The filter receives a map of business-local dates to time ranges. The same filtered result SHALL be used both to list slots and to check a submitted time, so a removed slot cannot be booked.

#### Scenario: Slot removed
- **WHEN** an add-on removes 10:00–10:30 on 2027-03-04 from the filtered slots
- **THEN** that time is not listed to visitors, and a booking submitted for it is rejected with 422 "The selected time is no longer available."

#### Scenario: Cached slots
- **WHEN** an add-on's data changes and it calls the plugin's slot-cache flush
- **THEN** the next slot request runs the filter again

### Requirement: Booking amount can be changed
When a booking is created, by a visitor or by the owner, the plugin SHALL pass the amount in minor units through the filter `solo_booking/booking_amount`, with the service, the submitted registered meta and the booking source. The returned non-negative integer SHALL be the amount the booking and its first payment use, deposit included.

#### Scenario: Discount applied
- **WHEN** an add-on returns 4000 for a 5000 service with a 50% deposit
- **THEN** the booking's amount is 4000 and the card payment asks for 2000

#### Scenario: Invalid amount
- **WHEN** the filter returns a negative number or a non-integer
- **THEN** the service's own price is used and the problem is logged

### Requirement: Outgoing emails can be changed or stopped
Before sending any plugin email, the plugin SHALL pass `to`, `subject`, `body`, `reply_to` and `attachments` through the filter `solo_booking/email`, with the email kind (such as `confirmation`, `cancellation`, `reminder`) and the booking. If the filter returns `false`, that email SHALL NOT be sent.

#### Scenario: Footer added
- **WHEN** an add-on appends a line to `body` for kind `confirmation`
- **THEN** the client's confirmation email contains that line

#### Scenario: Email stopped
- **WHEN** an add-on returns `false` for kind `reminder`
- **THEN** no reminder email is sent and `solo_booking/reminder_sent` does not fire for it

### Requirement: Add-on email placeholders
The registration object SHALL accept an email placeholder with a name, a label and a callback that returns its text for a booking. The placeholder SHALL be replaced in every editable email template and listed in `email_placeholders` of `GET options`.

#### Scenario: Placeholder used
- **WHEN** an add-on registers `{coupon_code}` and the owner adds it to the confirmation template
- **THEN** the confirmation email shows the booking's coupon code in its place

#### Scenario: Listed for the editor
- **WHEN** the settings screen loads
- **THEN** `email_placeholders` includes `coupon_code` after the core names

### Requirement: CSV exports can be changed
Each CSV export (`bookings`, `clients`, `payments`) SHALL pass its header row through `solo_booking/export/<name>/header` and each data row through `solo_booking/export/<name>/row`, with the source record. Values added by a filter SHALL be escaped like core cells.

#### Scenario: Column added
- **WHEN** an add-on adds "Coupon" to the bookings header and the booking's coupon to each row
- **THEN** the downloaded CSV has a "Coupon" column with those values

#### Scenario: Formula injection
- **WHEN** a filtered cell starts with `=`
- **THEN** it is written so a spreadsheet does not run it, as core cells are
