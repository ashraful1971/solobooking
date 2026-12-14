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
