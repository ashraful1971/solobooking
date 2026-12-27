## ADDED Requirements

### Requirement: Get started checklist
Until a service, working hours and a booking page exist, the Dashboard SHALL show a "Get started"
card with those steps plus optional Stripe. Each step links to its screen; publishing the page is one
click (`setup/booking_page`) and refreshes the checklist. The card disappears when the three required steps are done.

#### Scenario: One-click page
- **WHEN** the owner clicks Create my booking page
- **THEN** the step turns done and a View page link appears
