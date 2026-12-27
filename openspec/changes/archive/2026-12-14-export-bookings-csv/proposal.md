## Why
Owners need their data out: for taxes, backups or a spreadsheet. There is no export today.

## What Changes
- Admin endpoint `GET /bookings/export` returns `{ filename, csv }` for all bookings matching the same status filter and search as the Bookings list.
- Columns: Booking ID, Service, Customer, Email, Phone, Date, Start, End, Timezone, Status, Currency, Price, Paid, Payment method, Payment status, Notes, Booked at (UTC). Times in the business-local copy; money as decimals (e.g. `49.00`).
- `Support/Csv` builds RFC 4180 CSV with a UTF-8 BOM (Excel) and neutralises spreadsheet formulas (cells starting with `=`, `+`, `-`, `@`, tab or CR get a leading `'`).
- Bookings page gets an "Export CSV" button that downloads the file for the current filter and search.

## Non-goals
Excel/PDF formats, scheduled exports, import, column picker.

## Impact
- PHP: `Support/Csv`, export method on `BookingController` (or a small `BookingExport` service), route.
- UI: Bookings header button + download helper.
- Tests: unit (Csv), integration (auth, filter, columns, formula guard).
