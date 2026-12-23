# Design

## Context

See proposal.md for the reasons. Constraints that shape the approach:

- Nothing is released, so the `Create*` migrations change and there is no data to convert.
- WordPress 6.2+ and PHP 7.4+, on MySQL and MariaDB.
- `CLAUDE.md` decisions stay: UTC is authoritative with a business-local copy, slot writes go through
  `SlotGuard`, card payments end in `CardPayments::settle()`, no repositories.
- Test used for every column: *can it be added later without losing anything?* If yes, it waits. If the
  fact is known now and gone tomorrow, or the change would move existing rows, it is done now.

## Goals / Non-Goals

**Goals:** a schema that later features extend by adding, not by reshaping; every money record readable on
its own; one place that computes each derived figure.

**Non-Goals:** tuning beyond what was measured. 100,000 bookings is about 27 years at 10 a day.

## Target schema

```
booking_types 1 ───< bookings 1 ───< payments        schedule_exceptions    options
                RESTRICT       RESTRICT
```

| Table | Added | Removed | Changed |
|---|---|---|---|
| bookings | `service_name varchar(255)`, `currency char(3)`, `source varchar(20)`, `cancelled_at datetime NULL`, `cancelled_by varchar(20) NULL` | `payment_id` | `status` → `varchar(20)` |
| payments | `booking_id` (required), `purpose varchar(20)`, `currency char(3)` | | `status` → `varchar(20)`, `data` → `longtext`, `transaction_id` → `varchar(191)` |
| booking_types | | | `deposit_type` → `varchar(20)` |
| schedule_exceptions | | | `type` → `varchar(20)`, `external_id` → `varchar(191)` |

Indexes: bookings gain `(status, end_utc)` and lose `status` (a prefix of the other two) and `payment_id`;
`email` is indexed on 191 characters. Payments gain `booking_id`. The rest stay.

These tables, indexes and keys were created as plain SQL on MariaDB, with two prefixes in one database,
before they were written down here. The schema builder (D10) is designed but not prototyped.

## Decisions

### D1. The payment points at the booking

`payments.booking_id NOT NULL` with `ON DELETE RESTRICT`. The booking is written first, then its payment, in
the transaction that already exists. `Booking::payments()` is `hasMany`. `Booking::payment()` stays, as
`hasOne`: the oldest payment, which is the one made with the booking. Only that one can be pending or a card
payment, so checkout, expiry, the webhook and Mark as paid keep working on `payment`.

*Rejected:* a link table (a payment never covers two bookings); a `balance_paid` column (a second record of
money, without date, method or refund); `ON DELETE CASCADE` (one bug could erase financial records).

### D2. `purpose` is stored: `deposit`, `full`, `balance`

Today "deposit" is derived from `amount < booking.amount`, which would call an $80 balance a deposit. The
purpose is known when the payment is made. `PaymentPurpose` holds the constants. A payment that covers the
whole price is `full`, also when it is recorded later for a service without a deposit.

### D3. One place computes what was paid

`bookings.paid_amount` stays, because the client list sums it, and always equals the net received amount of
all payments of the booking. Five places write it today. They call one method on `Booking`, which sums the
payments, inside the transaction that changed them.

`balance_due` is computed, not stored: price less the payments received (before refunds, because money given
back is not owed again), and 0 while a payment is pending or when the booking does not hold its time.

### D4. `POST bookings/{id}/balance` records the rest

It runs in `SlotGuard::run()`, reads the rows again, refuses with 422 when `balance_due` is 0, creates one
completed cash payment for exactly that amount, and fires the existing `BOOKING_PAID` action. It sends no
email, as Mark as paid.

*Rejected:* reusing `mark_paid`. A double click there would record the deposit and then the balance. With
its own endpoint the second request finds nothing due. Also rejected: a free amount (an owner who gives a
discount or takes instalments is a feature to design, and the schema already allows it).

### D5. Currency on both tables

`char(3)`, upper case, set from the business currency when the booking is made. A payment copies its
booking's. A payment is a financial record and must be readable alone, and totals should not need a join.

- The gateway contract takes the currency as a parameter. `settle()` compares with the payment's currency,
  not the setting, which fixes the rejected booking.
- Totals (dashboard, payments summary, client total) add only the current business currency, since amounts in
  two currencies cannot be added. Lists, counts, exports, emails and the manage page show every record in
  its own. The currency setting says so in its help text.

*Rejected:* locking the setting after the first payment (a business that moves is stuck); totals per currency
(a report nobody asked for, possible later because the data is there).

### D6. Facts kept at the time they happen

- `service_name`: what the client agreed to. Every place that names the service *of a booking* reads it,
  search included. The colour, duration and link still come from the service.
  Trade-off: a corrected typo does not reach existing bookings. That is what a record is.
- `source`: `form` or `admin`. `cancelled_at` and `cancelled_by` (`owner`, `customer`) are set when a booking
  becomes cancelled, by the cancel action or by an edit, and cleared if it is confirmed again.

*Rejected:* a status log table (more rows and a screen, for one question owners ask); a buffer snapshot
(changing a service's buffer should apply to its upcoming bookings); a language column (emails use the site's
language and nothing would read it).

### D7. Keep one Stripe field, not the payment

`CardPayment::$details` keeps `livemode`, which the deletion rule (D8) needs. The dispute marker stays. The rest, with
`receipt_email`, is dropped, and `data` leaves the API. Everything else is in Stripe under `transaction_id`.

*Rejected:* cleaning `data` in the eraser. Data that is not stored cannot leak or be forgotten.

### D8. When a booking can be deleted

Blocked when any payment was received (completed or refunded) and is not a Stripe test payment (`data.livemode === false`). This
replaces "status is completed", which let a refunded payment be deleted. The server sends `can_delete`, so
the rule exists once. Deleting removes the payments first, then the booking, in one transaction.

### D9. A timezone change is one step

Settings are saved in `SlotGuard::run()`, all or none. When that changes `business_timezone`, then, for what
has not ended yet:

- **Bookings** keep `start_utc` and `end_utc`; `start_local`, `end_local` and `business_tz` are recomputed.
  The client was promised a moment.
- **Manual time off and custom hours** keep their local date and hours; the UTC times are recomputed. "Closed
  on 25 December" is about the calendar day.

Past rows keep what was true then. The logic lives in one service, `Services\Schedule\TimezoneChange`, which
gets both zones as arguments, because `TimezoneService` caches the zone per request.

*Rejected:* computing local times on every read (many readers, and the stored copy would still be wrong);
dropping the local columns (against a standing decision, and the week and month queries use them).

### D10. Migrations in the Laravel way

Tables are described with chained methods. This is the whole payments migration:

```php
public function up(): void {
	Schema::create( 'sb_payments', static function ( Blueprint $table ): void {
		$table->id();
		$table->foreignId( 'booking_id' )->constrained( 'sb_bookings' );
		$table->string( 'purpose', 20 );
		$table->bigInteger( 'amount' )->default( 0 );
		$table->bigInteger( 'refunded_amount' )->default( 0 );
		$table->char( 'currency', 3 );
		$table->string( 'method', 50 );
		$table->string( 'transaction_id', 191 )->nullable()->unique();
		$table->string( 'status', 20 )->default( PaymentStatus::PENDING )->index();
		$table->longText( 'data' )->nullable();
		$table->dateTime( 'paid_at' )->nullable()->index();
		$table->timestamps();
	} );
}

public function down(): void {
	Schema::dropIfExists( 'sb_payments' );
}
```

A change after 1.0.0 reads the same way:

```php
Schema::table( 'sb_bookings', static function ( Blueprint $table ): void {
	$table->string( 'location', 100 )->nullable();
	$table->string( 'phone', 50 )->change();
	$table->renameColumn( 'description', 'notes' );
	$table->dropColumn( 'customer_tz' );
	$table->index( [ 'status', 'location' ] );
} );
```

**Parts**, all in `core/Database/Schema/` except the first:

| Class | Job |
|---|---|
| `Migrator` | Runs the migrations that are not recorded yet, in order |
| `Schema` | `create`, `table`, `dropIfExists`, `hasTable`, `hasColumn`; runs the SQL |
| `Blueprint` | Collects columns, indexes, foreign keys and changes, and turns them into SQL |
| `ColumnDefinition` | `nullable`, `default`, `index`, `unique`, `change`, `constrained` |

Only methods that a migration or the change example above uses are written, and their opposites. Foreign keys always refuse to
delete a row that is referred to, so there is no method to choose that. The prefix, `InnoDB`, the
site's charset and the names of indexes (`idx_…`, `uq_…`) and foreign keys (`{prefix}sb_{table}_{column}_fk`)
are added by the builder, so a migration cannot forget them. Default values are escaped with
`$wpdb->prepare()`, table and column names with `%i`.

**Each migration runs once.** Names of finished migrations are stored in the option `sb_migrations`, one by
one. `sb_db_version` stays as the cheap check on each request; only when it differs does the `Migrator` look
for new ones.

- A statement that fails throws. The migration is not recorded, the version is not stored, the error is
  logged, and the next request tries again.
- MySQL cannot roll back table changes, so an interrupted migration runs again from its start. Each
  operation therefore skips what is already done (a table that exists, a column that is gone).
- A refused foreign key is logged and does not stop the install. Some hosts do not grant `REFERENCES`, and
  the services keep the data consistent without it.
- The `Migrator` runs under `DB::withLock()`, so two requests after an update do not change a table together.

*Rejected:*
- *Chained methods on top of `dbDelta`, running everything each time.* It looks like Laravel but breaks at
  the first rename: the `Create*` migration would add the old column again. `dbDelta` also cannot drop or
  rename, compares types as text (the 16 needless changes), and does not report errors.
- *`illuminate/database`.* It would clash with other plugins that ship another version, and is far larger
  than the four classes above.
- *A `migrations` table.* One option holds a short list of names.

Cost: `dbDelta` repaired a table that lost a column by hand; run-once migrations do not. Such a site
restores a backup, as with any other plugin table.

### D11. `varchar` for statuses, `longtext` for JSON, 191 for indexed text

`enum` lists live in the database and in PHP; adding "no-show" would alter the table on every site, and
WordPress turns strict mode off, so an unknown value is stored as an empty string. The constants and form
requests already check values. `json` is only a name for `longtext` on MariaDB and is missing on older
MySQL, and the plugin never queries inside it. 191 is the length WordPress core indexes; `$table->index( 'email', 191 )` sets it where the column is longer.

### D12. Query fixes

- `whereLower( 'email', … )` becomes `where( 'email', … )`, and `whereLower()` is removed. WordPress' default
  collations ignore case, and the privacy tools already rely on that.
- `Model::$timestamps` defaults to on. Services, time off and options were stamped in the database's timezone.

### API changes

| Endpoint | Change |
|---|---|
| `bookings`, `clients/profile` | + `service_name`, `currency`, `source`, `cancelled_at`, `cancelled_by`, `balance_due`, `can_delete`; − `payment_id`, `payment.data` |
| `dashboard`, `bookings/schedule` | `service` is the stored name, never null; `dashboard` + `currency` |
| `POST bookings/{id}/balance` | new; admin; returns the booking; 422 when nothing is due |
| `payments` | + `purpose`, `currency`, `booking.balance_due`; − `is_deposit`; `booking` is never null |
| `payments/summary`, `dashboard/statistics`, `clients` | totals in the business currency |
| `manage/{token}` | + `currency`, `balance_due` |

## Risks / Trade-offs

- [The payment link touches most booking and payment code] → `Booking::payment()` keeps its meaning, so most
  callers do not change. The link is the first task group and the full suite must pass before the next.
- [Totals leave out another currency without an amount shown] → help text at the setting; the list and the
  export still show every payment.
- [An owner corrects a wrong timezone, meaning 3 pm all along] → bookings keep their instant and the calendar
  shows the shifted time. The help text says so before saving.
- [A site with a case-sensitive collation finds a client only with the exact email] → rare and set by hand.
- [The schema builder is new code under every install] → it is the first task group, with unit tests on the SQL
  and integration tests on MySQL and MariaDB, and it replaces code that hides failures.
- [Without foreign keys on a restricted host] → logged; deletes already run in the right order.

## Migration Plan

1. Change the `Create*` migrations. `SOLO_BOOKING_VERSION` stays 1.0.0.
2. Development, e2e and visual sites: uninstall and activate the plugin, then seed again.
   An existing table is not changed by an edited `Create*` migration.
3. After 1.0.0 ships, `Create*` migrations are frozen. Every change is a new migration at the end of the list
   in `bootstrap/app.php`.
4. Rollback before release: revert the commits and reinstall.

## Known deviations from V8

- The booking dialog gains a Record balance action and Booked and Cancelled rows, which V8 does not have.
  They use the existing row, button and confirmation components.
