## ADDED Requirements

### Requirement: Customers can view and cancel their booking from a link
When the page URL has `sb_manage`, the form app SHALL render a Manage view instead of the booking
form: service, date and time (primary zone per `timezone_mode`, the other zone shown when the wall
clocks differ) and, when `can_cancel`, a Cancel button that asks for confirmation. An unknown token
SHALL show a friendly not-found state. After cancelling, a result state and a link to book again SHALL show.

#### Scenario: Cancel within the allowed window
- **WHEN** the customer confirms cancelling
- **THEN** the cancel endpoint is called, the heading reports the booking is cancelled and receives focus

#### Scenario: Cancelling is closed
- **WHEN** `can_cancel` is false for a live booking
- **THEN** no cancel button shows; the cut-off and the business contact are shown instead

### Requirement: A taken slot is recovered from
On a 409 from booking, the form SHALL clear the chosen time, refetch the month's slots and show an
inline message asking the customer to pick another time. On 422 it SHALL refetch slots and show the server message.

#### Scenario: Slot taken meanwhile
- **WHEN** another booking takes the chosen slot before submit
- **THEN** the slot disappears from the list and the message "That time is no longer available" is shown
