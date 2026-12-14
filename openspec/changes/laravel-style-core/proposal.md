## Why

The backend mixes styles: models return bare row objects, controllers hold SQL and interval
logic, QueryBuilder repeats itself across verbs and aggregates, raw SQL is scattered, and the
options endpoint accepts any key. The owner wants a Laravel-like core (thin controllers,
services own logic, expressive models, almost no raw SQL) that is easy to maintain and extend.

## What Changes

- Models hydrate rows into instances with `$fillable`, `$casts`, `belongsTo`/`hasMany`,
  `with()` eager loading, `findOrFail()` (`ModelNotFoundException` -> 404) and `exists()`.
  Numeric columns are now real numbers in JSON; `active` is a boolean.
- QueryBuilder is rewritten around shared `aggregate`/`write`/`fetch` paths; unused
  joins/having/bulk-insert are removed; Phase 1 guards and tests are kept.
- Raw SQL leaves models and controllers; the only remaining raw statements are
  `Core\DB` (transactions, advisory lock), `QueryBuilder::raw`, migrations and `uninstall.php`.
- New services: `DashboardService`, `OptionService`, `ScheduleExceptionService`,
  `BookingTypeService`, `StripeWebhookHandler` (split out of `BookingService`).
- **BREAKING (API)** options endpoint only stores a fixed list of keys; payments `DELETE`
  route removed; `GET` of a missing booking/type/option is 404 instead of `data: null`.
- Dashboard `total_revenue` is money received in the last 7 days (completed payments).
- Routes take middleware arrays; namespace no longer starts with a slash.
- `app()` becomes `Techimium\SoloBooking\app()`.
- Uninstall moves to a standalone `uninstall.php`; `Hooks/UninstallActions`,
  `Application::uninstall`/`undo_migrations` and `Constants\HookNames` are deleted.

## Impact

Affected code: `classes/Core/{QueryBuilder,Route,Application,helpers,Validation,Request}`,
all of `classes/App/Models`, `classes/App/Http/Controllers`, `classes/App/Services`,
`routes/api.php`, `solo-booking.php`, new `uninstall.php`, integration tests.
Frontend: see the consumer notes in the task hand-off (numeric/boolean JSON, 404 on show).
