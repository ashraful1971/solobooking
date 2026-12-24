## ADDED Requirements
### Requirement: Calendar follows the site week start
The customer calendar SHALL begin each week on the day set in WordPress `start_of_week`.

#### Scenario: Monday week start
- **WHEN** `start_of_week` is 1
- **THEN** the weekday header reads Mon through Sun

### Requirement: Natural timezone note
The timezone note SHALL name the zone once, e.g. "Times are in UTC." or "Times are in Eastern Time (New York)."

#### Scenario: UTC business
- **WHEN** the business timezone is UTC
- **THEN** the note reads "Times are in UTC."

### Requirement: Long service names fit on small screens
The service select SHALL truncate long names and the full name SHALL be shown beneath it.

#### Scenario: 390px viewport
- **WHEN** a service name exceeds the select width
- **THEN** the select text ends with an ellipsis and the full name is readable below
