# notifications Specification

## Purpose

TBD - created by archiving change add-v1-booking-features. Update Purpose after archive.

## Requirements

### Requirement: Customers are emailed about their booking
The customer SHALL receive a confirmation with the manage link, a cancellation email when the
booking is cancelled by the owner or by themselves, a reschedule email when the owner changes the
time, and one reminder `reminder_hours` before the start. Emails SHALL be translatable, show the
business time and, when different, the customer's local time, and include the business contact.

#### Scenario: Reschedule
- **WHEN** the owner changes a booking's time
- **THEN** the customer receives the new time and a fresh calendar invite, and the reminder is re-armed

### Requirement: The owner is emailed about customer cancellations
The owner SHALL receive an email when a customer cancels. The owner SHALL NOT be emailed about
bookings they create themselves.

#### Scenario: Customer cancels
- **WHEN** a customer cancels through the manage link
- **THEN** the owner receives one email naming the customer and service

### Requirement: Reminders are sent at most once
A recurring job running at least every 15 minutes SHALL send each approved booking one reminder
when its start is within `reminder_hours`. It SHALL skip cancelled, pending and past bookings and
bookings made inside the window, SHALL do nothing when `reminder_hours` is 0, and SHALL fire
`solo_booking/reminder_sent`.

#### Scenario: Repeated sweeps
- **WHEN** the job runs twice for the same booking
- **THEN** one email is sent

### Requirement: Cleanup on removal
Deactivating the plugin SHALL unschedule the reminder job, and uninstalling SHALL remove it along
with all plugin data.

#### Scenario: Uninstall
- **WHEN** the plugin is deleted
- **THEN** no reminder event remains scheduled

### Requirement: Paid conflicts are reported
When `solo_booking/payment_conflict` fires, the owner SHALL be emailed what happened, the customer's contact details and the amount, and told to refund in Stripe; the customer SHALL be emailed an apology, that the business will refund the payment, and a link to book again. Texts SHALL be translatable and escaped.

#### Scenario: Conflict
- **WHEN** a paid booking cannot be approved
- **THEN** both emails are sent

### Requirement: No cancellation email for past bookings
The customer SHALL NOT be emailed about cancelling a booking whose start is in the past.

#### Scenario: No-show
- **WHEN** the owner cancels a booking that started an hour ago
- **THEN** no customer email is sent

### Requirement: Owner learns of deposits to refund
The owner's self-cancellation email SHALL state a paid deposit and that it may need refunding.

#### Scenario: Paid deposit
- **WHEN** a customer cancels a booking with a paid deposit
- **THEN** the owner email shows the amount
