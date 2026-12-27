# Spec Delta

## ADDED Requirements

### Requirement: Payment type names the purpose
The payments list, the payment dialog and the export SHALL name a payment Deposit, Full payment or Balance from its stored purpose, and the export SHALL give each row its own currency.

#### Scenario: Export of two currencies
- **WHEN** a USD deposit and a EUR balance payment are exported
- **THEN** their rows read Deposit with USD and Balance with EUR

## MODIFIED Requirements

### Requirement: Payments list API filters before paginating
`GET /payments` SHALL apply `period` or `from`/`to`, `status`, `method`, `search`, `sort`/`direction` and `page`/`per_page` (1–100, default 10) before pagination, return `total` for the whole match, and carry on each row its booking with what is still owed for it, client, service, `state`, `reference`, `purpose`, `currency`, `can_mark_paid`, `received_amount` and UTC plus business-local effective date. Invalid filters respond 422; non-admins are refused.

#### Scenario: Filters apply to the whole dataset
- **WHEN** 25 payments exist, 9 are completed cash in the period, and `status=completed&method=cash&per_page=5&page=2` is requested
- **THEN** `total` is 9, `results` has 4 rows, all completed cash, and `has_more` is false

#### Scenario: Time basis
- **WHEN** a payment created 3 days ago was completed today, and a pending payment was created 3 days ago, and `period=today` is requested
- **THEN** only the completed payment is returned; with `period=last_7_days` both are, ordered by effective date newest first

#### Scenario: Business-local days
- **WHEN** the business zone is `America/New_York` and a payment was received at 02:00 UTC on 2026-12-20
- **THEN** it is returned for `from=to=2026-12-19` and not for `from=to=2026-12-20`, and `occurred_local` is `2026-12-19 21:00:00`

#### Scenario: Search
- **WHEN** `search` is a client's name fragment, an email, a service name, a Stripe transaction id or `P-<id>`
- **THEN** only payments linked to that client/service, or with that id/transaction, are returned and `total` counts only them

#### Scenario: Sorting is whitelisted
- **WHEN** `sort=client&direction=asc` is requested, then `sort=drop%20table`
- **THEN** the first orders by client name with a stable `id` tie-break and the second falls back to date descending

#### Scenario: State mapping
- **WHEN** a pending payment's booking is cancelled or expired
- **THEN** its `state` is `closed`, `status=pending` excludes it, `status=closed` and `status=all` include it, and `can_mark_paid` is false

#### Scenario: Validation and auth
- **WHEN** `status=foo`, `method=paypal`, `period=decade`, only `from`, `to` before `from`, or a 400-day range is sent
- **THEN** the response is 422 with a message; an unauthenticated request is refused and no payment data is returned

#### Scenario: Payment without booking
- **WHEN** a payment without a booking is written
- **THEN** the database refuses it, so every row in the list has its booking

#### Scenario: Two payments of one booking
- **WHEN** a booking has a completed deposit and a completed balance payment
- **THEN** both are listed as their own rows with the same booking, with the purposes `deposit` and `balance`

### Requirement: Payments summary covers the whole period
`GET /payments/summary` SHALL return, for the selected period only: the net received total and count, method totals, a zero-filled chart of at most 16 consecutive business-local-day buckets, counts per `state`, `has_any`, and cash to collect (amount, count, first two items). Received money, method totals, the chart and cash to collect SHALL include only payments in the current business currency; counts include all.

#### Scenario: Net totals
- **WHEN** completed payments of 5000 (500 refunded) and 3000 exist plus a fully refunded 4000, a failed 2000 and a pending 1000 in the period
- **THEN** `received` is `{ amount: 7500, count: 2 }` and the methods sum to 7500

#### Scenario: Chart buckets
- **WHEN** the period is 30 days
- **THEN** `chart.step` is 2, there are 15 buckets covering the 30 days without gaps, the amounts sum to `received.amount`, and an empty bucket is 0
- **AND** for a 5-day period `step` is 1 with 5 buckets

#### Scenario: Chart days are business-local
- **WHEN** a payment is received at 02:00 UTC and the business zone is `America/New_York`
- **THEN** it falls in the previous local day's bucket

#### Scenario: Counts ignore the list filters
- **WHEN** the summary is requested with `status=completed&search=ana`
- **THEN** the filters are ignored and `counts` reflects every payment in the period (`pending` excludes closed ones)

#### Scenario: Cash to collect
- **WHEN** pending cash exists for an upcoming approved booking, for a booking that already ended, for a cancelled booking, and a pending card payment exists
- **THEN** only the first counts in `cash_to_collect`; items are ordered by appointment start and limited to two

#### Scenario: Dashboard parity
- **WHEN** the same data is summarised for `period=last_7_days`
- **THEN** `received.amount` equals the dashboard's `total_revenue`

#### Scenario: Nothing recorded
- **WHEN** no payment exists
- **THEN** `has_any` is false, totals are 0, `chart.buckets` are zero-filled and `cash_to_collect.items` is empty

#### Scenario: Payments in another currency
- **WHEN** a completed 5000 payment in USD and a completed 3000 payment in EUR exist in the period and the business currency is EUR
- **THEN** `received` is `{ amount: 3000, count: 1 }`, `counts.completed` is 2, and the list shows both payments, each in its own currency
