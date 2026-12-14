## ADDED Requirements

### Requirement: Buffer time is enforced when a booking is saved
Each booking SHALL occupy its time plus the buffer after it (its type's buffer, else the
global `buffer_after` option). A booking write SHALL be rejected with a conflict when its own
time plus buffer would overlap an existing approved or pending booking's time plus that
booking's buffer. Slots offered to customers SHALL exclude the same times.

#### Scenario: Starting inside the previous booking's buffer
- **WHEN** a booking of a type with a 30-minute buffer ends at 13:00 and another booking
  starts at 13:00
- **THEN** the second booking is rejected with a conflict

#### Scenario: Starting after the buffer
- **WHEN** the next booking starts at 14:00
- **THEN** it is accepted

#### Scenario: Offered slots hide buffered times
- **WHEN** slots are requested after the first booking above exists
- **THEN** 13:00 is not offered and 14:00 is
