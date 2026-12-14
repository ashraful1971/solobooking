# admin-dashboard Specification

## Purpose

TBD - created by archiving change laravel-style-core. Update Purpose after archive.

## Requirements

### Requirement: Dashboard revenue is money received
`total_revenue` SHALL be the sum of completed payments received in the last 7 business-local
days, and SHALL equal the sum of the `trends.revenue` series.

#### Scenario: Old and refunded money is excluded
- **WHEN** completed payments of 2000 (today), 700 (3 days ago) and 5000 (10 days ago) exist,
  plus a pending and a refunded payment today, and an approved booking worth 9000
- **THEN** `total_revenue` is 2700

### Requirement: Get started checklist
Until a service, working hours and a booking page exist, the Dashboard SHALL show a "Get started"
card with those steps plus optional Stripe. Each step links to its screen; publishing the page is one
click (`setup/booking_page`) and refreshes the checklist. The card disappears when the three required steps are done.

#### Scenario: One-click page
- **WHEN** the owner clicks Create my booking page
- **THEN** the step turns done and a View page link appears
