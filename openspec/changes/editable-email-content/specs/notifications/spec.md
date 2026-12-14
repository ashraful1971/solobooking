## ADDED Requirements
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
Settings › Notifications SHALL show an "Email content" section where the owner picks one of the four emails, edits its subject and message, sees the available placeholders and the default text, and can reset it to default.

#### Scenario: Save and reset
- **WHEN** the owner edits the cancellation subject, saves, reloads, then resets it and saves
- **THEN** the edited subject is shown after reload, and after reset the field is empty and the default is used
