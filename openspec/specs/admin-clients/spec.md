# admin-clients Specification

## Purpose

TBD - created by archiving change add-clients-list. Update Purpose after archive.

## Requirements

### Requirement: Clients list
The admin SHALL have a Clients screen listing one row per distinct customer email (case-insensitive) found in bookings, showing name and phone from their latest booking, email, booking count, last and next booking time, and total paid, ordered by most recent booking first, paginated and searchable by name, email or phone.

#### Scenario: Same email, different case
- **WHEN** Ana booked twice as `ana@example.com` and once as `Ana@Example.com`
- **THEN** the Clients list shows one row for Ana with 3 bookings

#### Scenario: Search
- **WHEN** the owner searches "555-01"
- **THEN** only clients with a booking whose name, email or phone matches are listed

### Requirement: Client booking history
Selecting a client SHALL show their contact details and all their bookings, newest first, with date and time, service, status and amount.

#### Scenario: Open a client
- **WHEN** the owner clicks Ana in the Clients list
- **THEN** a drawer shows Ana's email and phone and her 3 bookings

### Requirement: Clients are admin-only
The clients endpoints SHALL require the same admin permission as the rest of the admin API.

#### Scenario: Anonymous request
- **WHEN** an anonymous visitor requests the clients endpoint
- **THEN** it is refused with no data
