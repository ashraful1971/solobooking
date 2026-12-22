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

### Requirement: Editable customer email content
The owner SHALL be able to set a subject and message for each customer email (confirmation, reminder, reschedule, cancellation). An empty value SHALL fall back to the built-in default text.

#### Scenario: Custom confirmation
- **WHEN** the owner saved the confirmation subject "See you soon, {customer_name}" and a customer named Ana books
- **THEN** Ana's confirmation email has subject "See you soon, Ana" and shows the saved message above the booking details

#### Scenario: Default when empty
- **WHEN** the reminder subject and message are empty
- **THEN** the reminder email uses the built-in default subject and message

### Requirement: Safe placeholders
Placeholders `{customer_name}`, `{service}`, `{business_name}` and `{date_time}` SHALL be replaced in subject and message; unknown placeholders are left as typed. The message SHALL be rendered as escaped plain text with line breaks preserved, never as HTML.

#### Scenario: HTML in customer name or message
- **WHEN** the message or the customer's name contains `<script>`
- **THEN** the email shows it as text and contains no script tag

### Requirement: Email content settings
Settings › Email templates SHALL let the owner pick one of the four emails (Booking confirmation,
Reminder, Rescheduled booking, Cancellation), edit its subject and message starting from the
server's translated default text, insert the available placeholders, preview it with sample
values and reset it to default. Only text that differs from the default SHALL be stored; an empty
stored value SHALL mean the default is used.

#### Scenario: Save and reset
- **WHEN** the owner edits the cancellation subject, saves, reloads, then resets it and saves
- **THEN** the edited subject is shown after reload, and after reset the field shows the default text, the stored option is empty and the default is used in the email

#### Scenario: Other emails untouched
- **WHEN** only the cancellation email was edited and saved
- **THEN** the confirmation subject field shows the default "Your booking is confirmed" and its option is empty
