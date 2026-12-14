## 1. Implementation
- [x] 1.1 Booking static scopes: paginated client aggregates (GROUP BY LOWER(email)) with search, and bookings for one email (case-insensitive)
- [x] 1.2 `ClientService` + thin `ClientController`; routes `GET /clients`, `GET /clients/bookings`
- [x] 1.3 Admin menu `Clients` (config order: after Bookings) and UI route `/clients`
- [x] 1.4 UI: `features/clients` list (table, mobile cards, search, pagination, empty/loading/error states) and `ClientDrawer`
- [x] 1.5 Integration tests: grouping, latest name/phone, counts, totals, last/next, search, pagination, auth
- [x] 1.6 Lint, PHP + UI checks green
