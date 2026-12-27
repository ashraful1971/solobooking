## Why
Owners want customer emails to sound like them: change the subject line and add their own note (directions, what to bring). Today all wording is fixed.

## What Changes
- The four customer emails (confirmation, reminder, reschedule, cancellation) each get an editable **subject** and **message**. The message is the text above the booking details table.
- Placeholders: `{customer_name}`, `{service}`, `{business_name}`, `{date_time}` (business timezone).
- Empty field = the built-in default text (current wording), so nothing changes for owners who never touch it, and translations keep working for defaults.
- Settings › Notifications gets an "Email content" section: pick an email, edit subject and message, see the placeholders, "Reset to default".
- The booking details table, manage link, calendar invite and footer stay automatic. Owner (admin) emails stay fixed.

## Non-goals
HTML/visual email editor, editing owner emails, test-send button, per-service templates.

## Impact
- PHP: new `Support/EmailTemplates` (defaults + placeholder rendering), `BookingMailer`, `OptionService` (allowed keys + sanitizing), `OptionController` index exposes defaults, email views.
- UI: `NotificationsPanel` (or a small `EmailContentSection` component), types.
- Tests: unit (placeholder rendering), integration (custom/default/escaped content in sent mail, sanitizing on save).
