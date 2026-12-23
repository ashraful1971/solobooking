# Solo Booking conventions

The rules for all PHP in this plugin. They follow Laravel's way of working, within what WordPress
and PHP 7.4 allow. `tests/Unit/ArchitectureTest.php` and `composer lint` enforce what a machine can check.

## Folders

```
solo-booking.php       Plugin header, constants, boot. No logic.
bootstrap/app.php      What is wired up: bindings, migrations, hooks, shortcodes, routes.
routes/api.php         Every REST route.
config/                Static configuration arrays.
app/                   This plugin.
  Http/Controllers     One per screen or resource.
  Http/Middleware      Who may call a route, and how often.
  Http/Requests        Input: sanitizing, validation, conversion to a DTO.
  Http/Resources       Output: the exact JSON of a model or DTO.
  Models               Tables: columns, casts, relations, scopes.
  Services/<Area>      Business logic.
  DTOs                 Typed data passed between layers.
  Constants            Statuses, types, hook names.
  Contracts            Interfaces with more than one realistic implementation.
  Exceptions           Errors with a meaning of their own.
  Hooks                WordPress actions and filters the plugin subscribes to.
  Admin/Menus, Shortcodes, Support
core/                  The framework. Knows nothing about bookings; never imports from app/.
database/migrations/   The history of the tables. Each class runs once per site.
resources/             Views (emails) and the React app.
```

## The path of a request

```
Route → Middleware → FormRequest → Controller → Service → Model
                                       ↓
                                   Resource → JSON
```

```php
Route::post( '/bookings', [ BookingController::class, 'store' ] );

public function store( StoreBookingRequest $request ): Response {
	$booking = $this->bookings->createFromAdmin( $request->toDto() );

	return BookingResource::make( $booking )->response( __( 'Booking has been created', 'solo-booking' ), Response::CREATED );
}
```

The router fills in a controller method's parameters by type: a `FormRequest` arrives sanitized and
validated, `int $id` comes from the URL, and any other class comes from the container.

## Rules

1. **Controllers** take a request, call a service and return a `Response`. No queries, no
   conditions about the business, no `new`.
2. **Form requests** own input. `filters()` sanitizes a field (default: `sanitize_text_field`), then
   `rules()` checks it, then `passedValidation()` checks what spans several fields. `labels()` holds
   translated names. `toDto()` hands typed data to the service. A field missing from `rules()` never
   reaches the controller.
   Emails use `trimEmail()`: the default can turn one valid address into another. Cast text to string in
   `toDto()`, because JSON clients may send numbers.
3. **Services** do one job for one area and get what they need through the constructor. If describing
   a service needs the word "and", split it. Hooks and shortcodes are created on every page load, so
   they call `app( Service::class )` when they run instead of taking constructor arguments.
4. **Models** describe a table: `$fillable`, `$casts`, `$hidden`, relations and `scope*` queries. They
   know nothing about HTTP. Load relations with `with()`; a relation is a protected method that
   returns `belongsTo()`, `hasOne()` or `hasMany()`.
5. **DTOs** carry structured data between layers: `final`, typed public properties, no logic beyond
   conversion. One or two values stay plain parameters.
6. **Resources** list every field a model or DTO sends. A model is never put in a response directly.
   Figures a report service computes may be returned as an array.
7. **Constants** hold every status, type, setting (`OptionName`) and hook name (`HookName`). No such string appears twice as a literal.
8. **Names**: classes `PascalCase`; methods, properties and variables `camelCase`, methods starting
   with a verb or reading as a question (`isBooked`); database columns and JSON keys `snake_case`.
9. **Types** on every parameter, property and return value PHP 7.4 can express. Cast only where
   untyped data enters (a request, an option, a raw row), not again further in.
10. **Docblocks** on every class, method, property and constant: one sentence saying what it is for,
    `@since`, then `@param`, `@return` and `@throws` where they apply. A comment inside code says why, not what.
11. **WordPress**: sanitize input, escape output (exception messages too), prepare SQL, check capability
    and nonce in middleware, prefix every global name, translate with the text domain `solo-booking`.
12. **PHP**: 7.4 syntax only, `declare(strict_types=1)`, `[]` never `array()`. The variable comes first in a
    condition: `$value === null`, never `null === $value` (JS too). No `match`, enums,
    `readonly`, `?->`, constructor promotion or named arguments.

Raw SQL lives only in `Core\Database`, `selectRaw()`-style scopes on models and `uninstall.php`.

## Migrations

Tables are created and changed with `Schema` and `Blueprint`, never with SQL:

```php
Schema::create(
	'sb_locations',
	static function ( Blueprint $table ): void {
		$table->id();
		$table->foreignId( 'booking_type_id' )->constrained( 'sb_booking_types' );
		$table->string( 'name' );
		$table->string( 'status', 20 )->default( LocationStatus::OPEN )->index();
		$table->timestamps();
	}
);

Schema::table(
	'sb_bookings',
	static function ( Blueprint $table ): void {
		$table->string( 'room', 100 )->nullable();
		$table->string( 'phone', 50 )->change();
		$table->renameColumn( 'description', 'notes' );
		$table->dropColumn( 'customer_tz' );
	}
);
```

- The builder adds the prefix, the engine, the charset and the names of indexes and foreign keys.
- `Migrator` runs each class once per site, in the order of `bootstrap/app.php`, and stores its name in the
  option `sb_migrations`. It looks for new ones when `SOLO_BOOKING_VERSION` changes.
- **Before 1.0.0 ships**, edit the `Create…Table` class and reinstall the plugin on your site.
  **After that**, never edit a migration: add a class such as `AddRoomToBookingsTable` at the end of the list.
- A status is a `string( …, 20 )` with a constants class, never an `enum`. JSON is `longText()`.
- `up()` may run again after a failure halfway. `Schema` skips what is done; a data change has to do so itself.

## What we leave out on purpose

- **Repositories**: model scopes already do that job.
- **An interface per class**: add one when a second implementation is realistic, as with `PaymentGateway`.
- **Facades and service providers**: `bootstrap/app.php` is short enough to read.
- **`authorize()` on requests**: WordPress checks permission before the callback runs, so it is middleware.

## Adding a feature

1. Table: `database/migrations/Create…Table.php` (see Migrations), listed in `bootstrap/app.php` and dropped in `uninstall.php`.
2. Model in `app/Models`, with casts, relations and scopes.
3. DTO, then a service method in `app/Services/<Area>`.
4. Form request with `rules()`, `labels()` and `toDto()`.
5. Resource, if it returns a model.
6. Controller method and a line in `routes/api.php`, inside the admin group unless visitors need it.
   Public routes need `RateLimitMiddleware`, and `PublicNonceMiddleware` when they write.
7. An integration test that calls the endpoint: success, invalid input, not allowed.

## Swapping a part

Write a class that implements the contract and change its line in `bootstrap/app.php`:

```php
$app->bind( PaymentGateway::class, Stripe::class );
```
