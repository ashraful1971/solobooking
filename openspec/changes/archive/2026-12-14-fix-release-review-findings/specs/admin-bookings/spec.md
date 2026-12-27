## ADDED Requirements

### Requirement: Paid amount reflects received payments
Changing a booking's service SHALL NOT change `paid_amount`.

#### Scenario: Service change on unpaid booking
- **WHEN** the service of an unpaid booking changes
- **THEN** `paid_amount` stays 0

### Requirement: Admin cannot set Pending
The booking drawer SHALL offer "Pending" only when the booking is already pending.

#### Scenario: Approved booking
- **WHEN** the owner edits an approved booking
- **THEN** the status choices are Approved and Cancelled
