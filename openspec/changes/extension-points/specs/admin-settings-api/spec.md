# Spec Delta

## MODIFIED Requirements

### Requirement: Only known settings are writable
The options endpoint SHALL store only the keys in the service's allowed list, plus the settings keys registered by add-ons, and ignore the rest. A registered key's sanitizer SHALL validate it like core keys, before anything is stored. Secrets, core and registered alike, stay write-only.

#### Scenario: Unknown key
- **WHEN** a request posts `currency` and `evil_key`
- **THEN** `currency` is stored and `evil_key` is not

#### Scenario: Registered add-on key
- **WHEN** an add-on registered `pro_reminder_sms` and a request posts it with `currency`
- **THEN** both are stored in one save

#### Scenario: Registered key rejected
- **WHEN** the sanitizer of `pro_reminder_sms` reports an error
- **THEN** the response is 422 with `errors.pro_reminder_sms` and no key from the request is stored
