## MODIFIED Requirements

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
