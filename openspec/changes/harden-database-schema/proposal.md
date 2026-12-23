# Proposal

## Why

Solo Booking has not been released, so the schema can still change for free. After 1.0.0 every change to
it means migrating real bookings and real money. A review of the schema, tested on MariaDB 10.11 and
MySQL 8 with 100,000 bookings and on WordPress 6.2 and 7.2, found that the base is sound (integer cents,
UTC, locked slot writes) but that several facts are stored in the wrong place, or not at all:

- A booking can hold one payment (`bookings.payment_id`). After a $20 deposit on a $100 service the other
  $80 cannot be recorded, and a service with a price but no deposit can never record any income.
- No amount has a currency. Changing the setting relabels all history, and a card payment that was open
  during the change arrives as "wrong currency", so its paid booking is rejected.
- Renaming a service rewrites past bookings. Who cancelled a booking, when, and whether it was made online
  or by the owner is known at that moment and then thrown away.
- The whole Stripe payment is stored, including the client's email, and the GDPR eraser does not touch it.
- Changing the business timezone leaves upcoming bookings and time off in the old one, so the calendar
  offers taken times and holidays move by hours.
- Foreign key names are fixed. A second site in the same database gets no foreign keys, without a message.
- A failed table change is still recorded as done. On WordPress 6.2 with MariaDB every update would also
  alter 16 columns that did not change.
- Migrations are SQL strings that all run again on every update. A later migration that renames or drops a
  column would be undone by the `Create*` migration before it.

## What Changes

- **Payments belong to a booking**: `payments.booking_id` (required) replaces `bookings.payment_id`, so a
  booking can have several payments. Each stores its `purpose`: deposit, full or balance.
- **Record balance**: one owner action that records the rest of the price as received in cash.
- **Currency on bookings and payments**: each amount keeps the currency it was made in. Totals count the
  current business currency only.
- **History that cannot be rebuilt later**: `service_name`, `source`, `cancelled_at` and `cancelled_by` on
  bookings, shown in the booking dialog.
- **Less personal data**: only the two Stripe fields the plugin uses are kept with a payment.
- **Deleting bookings**: blocked once real money was received, also after a refund. A booking paid with a
  Stripe *test* card can be deleted, so owners can clean up after testing. No test flag is added.
- **Timezone change**: upcoming bookings keep their instant and get the new local time; time off keeps its
  date and hours.
- **Laravel-style migrations**: tables are defined and changed with chained methods
  (`Schema::create()`, `Schema::table()`, `$table->string( 'name' )->nullable()`). No SQL in migrations.
  Each migration runs once and is recorded, as in Laravel. `dbDelta` is no longer used.
- **Reliable installs**: foreign key names carry the table prefix, a failed statement stops the update, and
  the next request continues where it stopped.
- **Column types and indexes**: `varchar` instead of `enum`, `longtext` instead of `json`, an index for the
  slot check (37 ms to 1.4 ms at 100,000 bookings), a client lookup that uses the email index (104 ms to
  0.6 ms), and UTC timestamps on every table.
- **BREAKING** (unreleased API only): booking responses lose `payment_id` and `payment.data`; payment rows
  carry `purpose` instead of `is_deposit`.

## Non-goals

- A clients table, staff, locations, group bookings, coupons, packages or custom form fields. Each is a new
  table or a new nullable column, so adding it later is as cheap as adding it now.
- A test-mode flag, separate test reports, currency conversion or totals per currency.
- Partial balance amounts, balance by card, or refunds from the plugin.
- A status log table, or snapshots of a service's buffer and description.
- Laravel features no migration here needs: batches, `migrate:rollback`, a command line, other databases.
- An upgrade migration. The `Create*` migrations change and the version stays 1.0.0.

## Capabilities

### New Capabilities

None. Every change belongs to a capability that exists.

### Modified Capabilities

- `booking-payments`: several payments per booking, recording the balance, currency per record, what is kept from Stripe.
- `admin-bookings`: when a booking can be deleted, booking history, balance action in the dialog.
- `admin-payments`: payment purpose, totals in the business currency, every payment has a booking.
- `admin-dashboard`: received money in the business currency; UTC timestamps on every table.
- `admin-clients`: total paid in the business currency.
- `booking-types`: renaming a service keeps the name on existing bookings.
- `admin-settings-api`: what a timezone change does to bookings and time off.
- `plugin-lifecycle`: migrations run once and fail visibly, several sites in one database.
- `privacy-compliance`: no personal data left in payment records after erasure.

## Impact

- **Database**: all `Create*` migrations except options change more than types; new order (payments after
  bookings) in `bootstrap/app.php`; new drop order in `uninstall.php`. Development sites must reinstall.
- **PHP**: new `Core\Database\Schema`, `Blueprint`, `ColumnDefinition` and `Migrator`; `Application`, `Booking`,
  `Payment`, `Migration`, `Model`; the booking, payment, client, dashboard and settings
  services that read or write payments, money or service names; the `PaymentGateway` contract (takes a
  currency); resources and CSV exports. One new endpoint: `POST bookings/{id}/balance`.
- **UI**: booking dialog, payments list and dialog, client history, dashboard agenda and the visitor's
  manage page format each amount in its own currency.
- **Tests**: schema, payment, refund, export and settings integration tests, plus the e2e and visual
  fixtures that insert `payment_id`.
- **Docs**: `docs/CONVENTIONS.md` and `CLAUDE.md` (migrations, payments, timezone); privacy policy text unchanged.
