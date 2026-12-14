# admin-settings-api Specification

## Purpose

TBD - created by archiving change laravel-style-core. Update Purpose after archive.

## Requirements

### Requirement: Only known settings are writable
The options endpoint SHALL store only the keys in the service's allowed list and ignore the rest;
secrets stay write-only.

#### Scenario: Unknown key
- **WHEN** a request posts `currency` and `evil_key`
- **THEN** `currency` is stored and `evil_key` is not

### Requirement: Payments are read-only
The API SHALL NOT offer deletion of payments.

#### Scenario: Delete attempt
- **WHEN** `DELETE /payments/1` is requested
- **THEN** the route does not exist (404)
