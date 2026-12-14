## 1. Implementation
- [ ] 1.1 Booking static scopes: paginated client aggregates (GROUP BY LOWER(email)) with search, and bookings for one email (case-insensitive)
- [ ] 1.2 `ClientService` + thin `ClientController`; routes `GET /clients`, `GET /clients/bookings`
- [ ] 1.3 Admin menu `Clients` (config order: after Bookings) and UI route `/clients`
- [ ] 1.4 UI: `features/clients` list (table, mobile cards, search, pagination, empty/loading/error states) and `ClientDrawer`
- [ ] 1.5 Integration tests: grouping, latest name/phone, counts, totals, last/next, search, pagination, auth
- [ ] 1.6 Lint, PHP + UI checks green
