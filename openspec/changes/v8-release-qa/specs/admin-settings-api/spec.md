## ADDED Requirements

### Requirement: Only supported currencies can be saved
`POST options` SHALL accept `currency` only from the supported two-decimal list (USD, EUR, GBP, AUD, CAD, CHF, INR), stored upper-case, and SHALL reject any other new value with a `currency` field error without storing anything.

#### Scenario: Zero-decimal currency
- **WHEN** an admin posts `currency=JPY` together with another setting
- **THEN** the response is a validation error on `currency` and neither value is stored

#### Scenario: Supported in lower case
- **WHEN** an admin posts `currency=eur`
- **THEN** `EUR` is stored

#### Scenario: Unchanged legacy value
- **WHEN** an unsupported currency is already stored and the same value is posted with other settings
- **THEN** the other settings are saved
