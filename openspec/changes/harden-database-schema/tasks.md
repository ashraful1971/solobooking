# Tasks

Each group ends with `composer lint`, `composer test`, `composer test:integration` and, where it touches
the UI, `npm run typecheck && npm run build && npm run lint:js && npm test` passing.

## 1. Laravel-style migrations

- [x] 1.1 `Core\Database\Schema\Blueprint` and `ColumnDefinition`: columns, modifiers, indexes and foreign keys to SQL (design D10) → verify: `SchemaBuilderTest` reads the created table back, incl. an escaped default and a long index
- [x] 1.2 `Schema`: `create`, `table`, `dropIfExists`, `hasTable`, `hasColumn`; a failed statement throws, a refused foreign key is logged → verify: integration tests on a scratch table for create, add, change, rename and drop, each run twice; a refused key; two prefixes in one database
- [x] 1.3 `Migrator` with the option `sb_migrations`, under a lock; `Application` uses it for activation and updates; `uninstall.php` deletes the option → verify: `SchemaInstallTest` for first run, second run (no migration runs), a new migration added later (only that one runs), a failing one (earlier ones recorded, version not stored)
- [x] 1.4 Rewrite the five `Create*` migrations with `Schema::create()`; `enum` → `string( 20 )`, `json` → `longText`; remove `addTable()`, `dropTable()` and `addForeignKey()` (D11) → verify: `SchemaInstallTest`; `ArchitectureTest` gains a rule that `database/migrations` contains no SQL or `$wpdb`
- [x] 1.5 `Model::$timestamps` on by default; remove the overrides (D12) → verify: test with a -06:00 session for services and options; the flag had no other value left, so it is removed
- [x] 1.6 Install, use and uninstall once by hand on WordPress 6.2 and the latest version, with MariaDB and MySQL 8 → verify: same tables on all four. Done with the release zip on WordPress 6.2 and 7.2, MariaDB 10.11 and MySQL 8.0: same tables, booking → deposit → balance → timezone change → cancel works, nothing left after uninstall
- [x] 1.7 Document creating and changing a table in `docs/CONVENTIONS.md`; update the migrations notes in `CLAUDE.md` → verify: the documented example runs as written

## 2. Payments belong to bookings

- [x] 2.1 `CreatePaymentsTable`: `booking_id`, `purpose`, index and foreign key; `CreateBookingsTable`: drop `payment_id`, its index and key. Reorder `bootstrap/app.php`; drop payments first in `uninstall.php` → verify: `SchemaInstallTest` and the uninstall test
- [x] 2.2 Add `Constants\PaymentPurpose`. `Payment::booking()` = `belongsTo`, `Booking::payment()` = `hasOne`, `Booking::payments()` = `hasMany`; adapt `Payment::scopeMatching()` and `scopeForList()` → verify: `ModelTest`, `QueryLayerTest`, `PaymentsSummaryTest`
- [x] 2.3 `PublicBookingService` and `BookingService::createFromAdmin()` write the booking, then its payment with its purpose → verify: booking tests, incl. a deposit equal to the price stored as `full`
- [x] 2.4 One method on `Booking` sets `paid_amount` from its payments (D3); use it in `CardPayments`, `StripeWebhookHandler` and `BookingService` → verify: tests for a partial and a full refund of one of two payments
- [x] 2.5 Update `tests/e2e/fixtures`, `tests/e2e/support/wp.ts` and `tests/visual/fixtures` to the new link → verify: `npm run e2e`
- [x] 2.6 Update the payments notes in `CLAUDE.md` → verify: no code or guide uses `bookings.payment_id`

## 3. Record the balance

- [x] 3.1 `Booking::balanceDue()` (D3) → verify: tests for no payment, pending deposit, paid deposit, refunded part, cancelled booking
- [x] 3.2 `BookingService::recordBalance()` in `SlotGuard::run()` and `POST /bookings/{id}/balance` in the admin group → verify: endpoint tests for success, a second request (422), a booking without a deposit, not an admin
- [x] 3.3 Resources: `balance_due` on bookings; `purpose` instead of `is_deposit` on payments; Balance in the payments export → verify: resource and export tests
- [x] 3.4 Booking dialog: Record balance with confirmation, toast and error state; labels use `paid_amount` and `balance_due`; delete `remainingBalance()`. Payments list and dialog show the purpose → verify: Jest for the labels, e2e for deposit → balance → "Paid", keyboard and focus as in the other confirmations, at 390px too

## 4. Currency per record

- [x] 4.1 `currency` on both tables, set when a booking is made; the balance copies the booking's → verify: test after changing the setting
- [x] 4.2 `PaymentGateway::create()` takes a currency; `settle()` compares with the payment's (D5) → verify: a USD payment that arrives after a change to EUR approves the booking
- [x] 4.3 Totals in `PaymentReport`, `DashboardService` and `scopeClients()` count the business currency only → verify: tests with two currencies for each, and dashboard = payments summary
- [x] 4.4 Emails, both exports, resources and the manage page use the record's currency → verify: export, mailer and manage tests with a changed setting
- [x] 4.5 UI: `formatMoney()` takes a currency for amounts of a record; help text at the currency setting → verify: Jest, and e2e with a booking in the old currency

## 5. Facts of the booking

- [x] 5.1 `service_name` on bookings, written on creation; every reader of a booking's service name uses it, incl. `scopeMatching()`, mailer, exports, resources, privacy export; UI drops the "Service removed" fallbacks → verify: rename test over list, search, email, export and manage page
- [x] 5.2 `source`, `cancelled_at`, `cancelled_by` with constants; set by create, cancel and edit, cleared when confirmed again → verify: tests for form, admin, client cancel, owner cancel, edit to cancelled and back
- [x] 5.3 Booked and Cancelled rows in the booking dialog → verify: Jest, and screenshots of the dialog reviewed at 1280 and 390 px (it has no stored baseline)

## 6. Stored payment data and deletion

- [x] 6.1 `CardPayment::$details` keeps only `livemode`; remove `data` from `BookingPaymentResource` and the TypeScript type (D7) → verify: a payment with `receipt_email` stores no email; the lost-dispute test still passes
- [x] 6.2 Deletion rule and `can_delete` (D8); delete all payments, then the booking; the UI uses the field → verify: tests for paid, refunded, test card, unpaid
- [x] 6.3 Privacy test: after erasing a client who paid by card, no plugin table contains their email

## 7. Timezone change

- [x] 7.1 `Services\Schedule\TimezoneChange` (D9), called by `OptionService::save()` inside the lock when the zone changes → verify: tests for an upcoming booking, a past booking, a day off, custom hours, a DST boundary, a failure that rolls back, and saving the same zone
- [x] 7.2 Slot picker after a change does not offer the taken time → verify: integration test on `GET /admin/slots`
- [x] 7.3 Help text at the timezone setting; timezone note in `CLAUDE.md` → verify: settings e2e

## 8. Indexes and lookups

- [x] 8.1 Bookings: add `(status, end_utc)`, remove `status`, index `email` on 191 → verify: `EXPLAIN` test of the slot check with 10,000 past bookings
- [x] 8.2 `where( 'email', … )` in `ClientService`; remove `whereLower()` and its tests → verify: mixed-case test and `EXPLAIN` uses the email index

## 9. Final check

- [x] 9.1 Reinstall the development site, then run all suites: unit, integration, Jest, e2e, visual
- [x] 9.2 `bin/make-pot.sh`, `bin/build-release.sh`, then install, use and uninstall the zip on a clean site → verify: no `sb_` table or option remains
- [x] 9.3 Independent code review of the whole change, findings fixed
- [x] 9.4 `openspec validate harden-database-schema --strict` passes
