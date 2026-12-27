## ADDED Requirements
### Requirement: Export bookings as CSV
The owner SHALL be able to download all bookings that match the current Bookings status filter and search as a CSV file with a header row and one row per booking.

#### Scenario: Export filtered bookings
- **WHEN** the owner filters Bookings by "Confirmed" and clicks Export CSV
- **THEN** a file named `solo-booking-bookings-YYYY-MM-DD.csv` downloads containing only confirmed bookings, across all pages

#### Scenario: Only the owner can export
- **WHEN** a request to the export endpoint has no admin session
- **THEN** it is refused and no data is returned

### Requirement: Spreadsheet-safe CSV
Exported cells SHALL be quoted per RFC 4180, the file SHALL start with a UTF-8 BOM, and any cell beginning with `=`, `+`, `-`, `@`, tab or carriage return SHALL be prefixed with `'`.

#### Scenario: Formula in a customer name
- **WHEN** a booking's customer name is `=HYPERLINK("http://x")`
- **THEN** the exported cell is `'=HYPERLINK(""http://x"")` inside quotes and is not run as a formula
