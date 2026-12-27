## 1. Model layer and QueryBuilder
- [x] 1.1 Hydration, `$fillable`, `$casts`, relations, `with()`, `findOrFail`, `exists`
- [x] 1.2 QueryBuilder dedup; Phase 1 guards and tests kept
- [x] 1.3 Booking/ScheduleException/Validation raw SQL moved to builder and scopes

## 2. Services and controllers
- [x] 2.1 DashboardService + revenue fix
- [x] 2.2 OptionService (allowed keys) + per-request option cache
- [x] 2.3 ScheduleExceptionService, BookingTypeService; deletes via services
- [x] 2.4 StripeWebhookHandler split from BookingService
- [x] 2.5 Remove payments DELETE route

## 3. Infrastructure
- [x] 3.1 Middleware arrays; route group; namespace fix
- [x] 3.2 Namespaced `app()` helper
- [x] 3.3 Standalone `uninstall.php`; remove uninstall plumbing
- [x] 3.4 Delete `HookNames`

## 4. Verification
- [x] 4.1 Integration tests for each of the above; unit, integration, phpcs green
- [x] 4.2 Smoke admin dashboard, booking form and REST endpoints on the local site
