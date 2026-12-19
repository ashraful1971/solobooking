## MODIFIED Requirements

### Requirement: Revenue nets out partial refunds
Revenue SHALL subtract the refunded amount (`refunded_amount`) recorded on completed payments, using
the same definition of net receipts and the same receipt time (`paid_at`) as the Payments screen.

#### Scenario: Partial refund
- **WHEN** a 2000 payment has 500 refunded
- **THEN** revenue counts 1500

#### Scenario: Same figure as Payments
- **WHEN** the dashboard's last 7 days and the Payments summary for `period=last_7_days` are computed on the same data
- **THEN** `total_revenue` equals `received.amount`
