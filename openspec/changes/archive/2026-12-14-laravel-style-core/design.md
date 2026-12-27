## Decisions

- **Models are hydrated instances, not row objects.** `QueryBuilder` bound to a model
  (`Model::query()`) returns `Model` instances; an unbound builder still returns plain
  rows. Attributes are cast once on hydration/assignment (`int`, `bool`, `json`), so
  `$booking->amount` is an int everywhere and `JsonSerializable` emits those types.
  Property access (`$booking->status`) is unchanged for existing callers.
- **No Repository, no Eloquent clone.** The builder keeps its snake_case API; new methods are
  only what the code needs now: `with`, `findOrFail`, `exists`, `pluck`, `countBy`, `like`.
  Removed because nothing used them: joins, `join_raw`, `having`, `or_having`, bulk `insert`.
- **Mass-assignment guard lives in the builder.** When bound to a model, `create()`/`update()`
  keep only `$fillable` columns, so both `Booking::create()` and
  `Booking::query()->where()->update()` are guarded. Non-fillable keys (id, timestamps) are
  dropped silently, as in Laravel; tests that need a past timestamp write it with `$wpdb`.
- **Relations are protected methods returning a `Relation` descriptor.** `with('bookingType')`
  runs one extra query for the whole set (`WHERE id IN (...)`). Accessing an unloaded
  relation lazy-loads it. Only `belongsTo` and `hasMany`, the two shapes the schema has.
  JSON includes loaded relations under snake_case keys (`booking_type`).
- **Joins replaced by eager loading, SQL by PHP where the data is small.** Dashboard lists use
  `with('bookingType')`; `getBookedSlotsForMonth` and `isBooked` no longer join. `isBooked`
  fetches bookings that could reach the proposed start through the widest buffer in use
  (`MAX(buffer_time)` or the global default) and applies each booking's own buffer in PHP,
  so the result is exact. Runs inside `withSlotGuard`.
- **Not-found is an exception.** `findOrFail` throws `ModelNotFoundException` (code 404);
  `ApiExceptionHandler` maps it to 404 with the model's message. Services use it for
  cancel/update/delete; `BookingService::findBookingTypeOrFail` stays a 422 on purpose
  (the type id arrives in the request body, it is not a missing URL resource).
- **Services own writes.** Controllers validate, call a service, return a response.
  `BookingTypeService` (create/update/archive-or-delete), `ScheduleExceptionService`
  (business-local -> UTC interval), `OptionService`, `DashboardService`. Deletes go through
  services, which flush the slot cache.
- **Options.** `OptionService::ALLOWED` is the explicit list of writable keys (the settings
  UI keys plus `timezone_mode`, `buffer_before`); other keys are ignored, not rejected, so a
  stale client cannot break a save. `Option` caches the whole table per request and clears it
  after any write through the builder (`Model::written()` hook); `Option::set()` is the upsert.
- **Webhook split.** `StripeWebhookHandler` owns Stripe events and calls the now public
  `BookingService::withSlotGuard()`, so slot writes still go through one guard.
- **Dashboard revenue.** The card says "last 7 days", so `total_revenue` is the sum of
  `completed` payments whose `updated_at` falls in the last 7 business-local days, and the
  trend series uses the same data; the card total equals the trend sum. Previously the card
  summed all-time approved booking `amount` while the trend summed `paid_amount`.
  Key names are unchanged. A payment counts on the day it was completed (`updated_at`;
  payments are not edited after completion). Table timestamps are treated as UTC, as the
  pending-expiry cron already does, and bucketed into business-local days in PHP.
- **Routing.** `Route::middleware()` takes a class or an array, run in order; the first result
  other than `true` is returned. Admin routes use one `Route::group` with `AuthMiddleware`.
  Validation stays in controllers via `FormRequest::validate()` (already before any service
  call), no method injection. The REST namespace was `'/solo-booking/v1'`, which WordPress
  flags as incorrect usage; it is now `solo-booking/v1` (same URLs).
- **Helper without a global.** `Techimium\SoloBooking\app()` replaces global `app()`, which could
  bind to another plugin's (Acorn/Sage). Call sites import it with `use function`.
- **Uninstall without booting.** `uninstall.php` drops the five tables (bookings first because
  of foreign keys), deletes `sb_db_version`, `sb_slots_version`, `solo_booking_log_suffix`,
  `sb_*` transients and the expiry cron event. Table names are repeated there on purpose
  (no autoloader); `UninstallTest` fails if a plugin table is left behind. The plugin no
  longer registers an uninstall hook, which also removes the manual `uninstall_plugins`
  option edit. The plugin has not shipped, so no stale hook entry needs cleaning up.
- **Raw SQL, where it remains.** `Core\DB` (transactions, `GET_LOCK`), `QueryBuilder::raw`
  (escape hatch), migrations, `uninstall.php`. `Validation` `exists`/`active` rules now use
  the builder.
- **`HookNames` deleted.** Its two constants named WordPress core hooks used once each
  (`BookingMailer`); an indirection over a stable core string adds nothing. Plugin-owned hook
  names stay in the `BaseHook` subclasses that register them.
- **`Core\Request` tolerates a null body** (`json_decode((string) ...)`), found when a test
  dispatched a bodiless in-process REST request.

## Risks

- JSON types change (ints, bool `active`, decoded payment `data`); the UI already wraps these
  in `Number()` but must be checked (listed in the hand-off).
- Silent drop of non-fillable keys can hide a typo; mitigated by tests per model write path.
