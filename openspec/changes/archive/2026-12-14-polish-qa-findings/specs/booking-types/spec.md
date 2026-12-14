## ADDED Requirements

### Requirement: Price and deposit inputs are bounded
Price and fixed deposit SHALL be integer cents between 0 and 100000000; the server SHALL reject
non-integer strings. The service form SHALL show an inline error and block saving for unreadable
or overlarge amounts.

#### Scenario: Absurd price
- **WHEN** the owner types 1e400
- **THEN** an inline error shows and Create is disabled


### Requirement: Service active toggle is named
The active switch on a service card SHALL have the accessible name "Active: <service name>".

#### Scenario: Switch name
- **WHEN** a screen reader reads the switch
- **THEN** it announces "Active: <service name>"
