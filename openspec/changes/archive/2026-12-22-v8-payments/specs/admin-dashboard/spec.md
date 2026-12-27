## MODIFIED Requirements

### Requirement: Revenue nets out partial refunds
Received money SHALL subtract the refunded amount (`refunded_amount`) recorded on completed payments, in `days[].received`
and `totals.received`, using the same definition of net receipts and the same receipt time (`paid_at`) as the Payments screen.

#### Scenario: Partial refund
- **WHEN** a 2000 payment completed today has 500 refunded
- **THEN** today's `received` is 1500 and `totals.received` counts 1500

#### Scenario: Refund after the period
- **WHEN** a payment completed inside the period is partially refunded later
- **THEN** it still counts on its `paid_at` day, net of the refund

#### Scenario: Same figure as Payments
- **WHEN** the dashboard's last 7 days and the Payments summary for `period=last_7_days` are computed on the same data
- **THEN** `totals.received` equals `received.amount`
