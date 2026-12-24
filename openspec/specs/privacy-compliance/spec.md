# privacy-compliance Specification

## Purpose
Defines Solo Booking's integration with WordPress's built-in personal-data export and erasure
framework, covering the customer personal data (name, phone, email, message) stored on booking
records.

## Requirements

### Requirement: Customer bookings can be exported via the core personal-data export tool
The system SHALL register a personal-data exporter so that running WordPress's Tools → Export
Personal Data for a given email address includes that customer's Solo Booking history.

#### Scenario: Exporting a customer's data
- **WHEN** a site administrator runs the core personal-data export tool for an email address
  that has one or more Solo Booking bookings
- **THEN** the export includes those bookings' service, date/time, status, and the
  name/phone/email/message submitted with each

#### Scenario: Exporting an email with no bookings
- **WHEN** the core personal-data export tool is run for an email address with no Solo Booking
  bookings
- **THEN** the exporter reports no data for that email, without error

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

### Requirement: Suggested privacy policy content is available to site owners
The system SHALL register suggested privacy-policy content via WordPress's privacy-policy
content hook, describing what personal data the plugin collects and why.

#### Scenario: Privacy policy content suggestion
- **WHEN** a site administrator views the suggested privacy policy content screen in wp-admin
- **THEN** Solo Booking's entry is present, describing that it collects name, phone, email, and
  an optional message when a customer books, and (when Stripe is configured) that payment data
  is sent to Stripe
