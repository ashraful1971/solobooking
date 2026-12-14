## ADDED Requirements

### Requirement: Validation messages use human field labels
Validation messages SHALL name fields with translated labels supplied by the request (falling back
to the humanised key), e.g. "Price must be at least 0."

#### Scenario: Negative price
- **WHEN** price is -1
- **THEN** the message is "Price must be at least 0."
