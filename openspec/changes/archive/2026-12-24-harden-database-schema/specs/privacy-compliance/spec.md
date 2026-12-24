# Spec Delta

## MODIFIED Requirements

### Requirement: Customer bookings can be erased via the core personal-data erasure tool
The system SHALL register a personal-data eraser so that running WordPress's Tools → Erase
Personal Data for a given email address removes or anonymizes that customer's identifying
information on their Solo Booking records.

#### Scenario: Erasing a customer's data
- **WHEN** a site administrator runs the core personal-data erasure tool for an email address
  that has one or more Solo Booking bookings
- **THEN** the name, phone, email, and message fields on those bookings are removed or
  anonymized
- **AND** the underlying booking record (service, date/time, status) is preserved for the
  business's own scheduling/financial history, consistent with erasure requirements that allow
  retaining data needed for legitimate business records

#### Scenario: Client who paid by card
- **WHEN** the tool is run for a client who paid by card
- **THEN** no plugin table contains their name, phone or email any more, and the payment's amount, date and gateway id are kept
