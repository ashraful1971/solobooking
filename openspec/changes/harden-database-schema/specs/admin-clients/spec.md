# Spec Delta

## ADDED Requirements

### Requirement: Client totals are in the business currency
A client's total paid, in the list, the profile, sorting and the export, SHALL include only bookings in the current business currency.

#### Scenario: Client with two currencies
- **WHEN** a client paid 5000 in USD and 3000 in EUR and the business currency is EUR
- **THEN** the total paid is 3000 EUR and both bookings appear in the client's history in their own currency

### Requirement: Client lookup uses the email index
Opening a client's profile SHALL find their bookings through the index on email, ignoring case.

#### Scenario: Different case
- **WHEN** bookings exist for `Ana@Example.com` and `ana@example.com` and either profile is opened
- **THEN** both bookings are returned and the query plan uses the email index
