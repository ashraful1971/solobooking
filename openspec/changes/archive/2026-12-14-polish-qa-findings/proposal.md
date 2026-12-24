## Why

End-to-end QA found product gaps: a customer only learns after submitting that a paid service has
no way to pay, "Approved" wording is inconsistent with the "Confirmed" filter, search ignores
customer contact details, validation messages show raw field keys, absurd prices silently save as
zero, the service toggle has no accessible name, and deleting a booking orphans its payment while
revenue still counts it.

## What Changes

- Paid service with no available payment method: the customer form says so as soon as the service
  is chosen and hides the rest of the form. Settings -> Payments warns the owner and the Get
  started checklist adds a required "Choose how customers pay" step.
- "Confirmed" replaces "Approved" for the `approved` status in badges, drawer, dashboard and emails.
- Booking search also matches customer email and phone.
- Validation messages use translated field labels supplied per request.
- Price/deposit: inline frontend error for unreadable or overlarge input; backend max of 100000000 cents.
- Service active toggle is named "Active: <service>".
- A booking with a completed payment cannot be deleted (422); other deletes remove their payment row
  in the same transaction. The UI disables Delete and explains why.

## Impact

`classes/Core/Validation.php`, `classes/App/Http/Requests/*`, `BookingService`, `Booking`,
`PaymentSettings`, `SetupService`, `OptionController`, `BookingStatus`, email views,
`ui/src/**`, e2e specs.
