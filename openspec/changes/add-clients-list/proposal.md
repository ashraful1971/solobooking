## Why
Solo pros think in clients, not bookings: "when did Ana last come, how much has she paid?" Today they must search bookings one by one.

## What Changes
- New admin screen **Clients** (menu + route `#/clients`, between Bookings and Services).
- Clients are derived from bookings, grouped by email (case-insensitive). No new table, so privacy export/erase and uninstall need no change.
- List shows name and phone (from the latest booking), email, number of bookings, last/next booking date, total paid. Newest activity first, paginated, searchable by name/email/phone.
- Clicking a client opens a drawer with contact details and their booking history (date/time, service, status, amount).
- Endpoints: `GET /clients?page=&search=` and `GET /clients/bookings?email=` (admin only).
- Responsive: cards at 782px and below, like Bookings.

## Non-goals
Editing clients, notes/tags per client, merging clients, client CSV export, a clients table.

## Impact
- PHP: `ClientController`, `ClientService` (aggregate query as a static scope on `Booking`), routes, menu `Menus/Clients` + config.
- UI: `features/clients/{index.tsx,api.ts,components/ClientDrawer.tsx}`, route config, query keys.
- Tests: integration (grouping, case-insensitive email, latest name, totals, search, pagination, auth).
