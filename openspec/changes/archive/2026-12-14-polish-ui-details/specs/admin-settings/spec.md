## ADDED Requirements
### Requirement: Admin calendars and availability follow the site week start
Admin calendars and the Availability weekly rows SHALL start on the WordPress `start_of_week` day.

#### Scenario: Monday week start
- **WHEN** `start_of_week` is 1
- **THEN** Availability rows are listed Monday to Sunday

### Requirement: Time zone select shows the stored value
The Profile time zone select SHALL display the stored business timezone, including UTC and fixed offsets.

#### Scenario: Fixed offset
- **WHEN** the stored timezone is `+05:30`
- **THEN** the select shows "UTC+05:30"
