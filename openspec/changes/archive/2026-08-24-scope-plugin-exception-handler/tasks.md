## 1. Remove the global handler

- [x] 1.1 Remove the `set_exception_handler(array($this, 'exception_handler'))` call from
      `Application::__construct()` (`classes/Core/Application.php:75`). Verify by reading the
      diff.
- [x] 1.2 Decide whether to delete `Application::exception_handler()` entirely or repurpose its
      formatting logic as a private helper called only from the REST error path (task 2) —
      either way, confirm no remaining caller invokes it as a global PHP error handler. Verify
      by grepping for `exception_handler` across `classes/`. Deleted entirely — its formatting
      logic was already effectively duplicated by `ApiExceptionHandler`, which is what the REST
      path uses now that its catch is widened (task 2.1/2.2).

## 2. Keep REST error handling self-contained

- [x] 2.1 Widen `ApiExceptionHandler::get_response()`'s parameter type from `Exception` to
      `\Throwable` (its body already only calls `getMessage()`/`getCode()`, both available on
      `Throwable`). Verify by reading the diff and confirming the method signature and its
      internal logic compile/typecheck.
- [x] 2.2 Widen the `catch (Exception $exception)` in `Route::resolve_route()`
      (`classes/Core/Route.php:401`) to `catch (\Throwable $exception)`. Verify by reading the
      diff.
- [x] 2.3 Confirm `Application::maybe_upgrade()`'s existing local `try/catch(\Throwable)`
      (`Application.php:154-159`) needs no changes — it's already self-contained. Verify by
      re-reading the method.

## 3. Tests

- [~] 3.1-3.2 Skipped: `ApiExceptionHandler`/`Route` depend on `WP_REST_Response`/WordPress REST
      classes with no available stub in this repo's test setup (no `wp-stubs`/Brain Monkey in
      `composer.json`, nothing in `tests/bootstrap.php`) — the same category of missing WP
      runtime as the DB-backed tests skipped elsewhere (see `fix-cash-payment-flow`'s tasks.md
      for that decision, made once with the user and applied across all 13 proposals). Verified
      instead with `php -l`, `composer test` (49/49 existing tests still pass), and `phpcs`
      (0 errors on all three changed files).

## 4. Manual verification

- [~] 4.1-4.2 Skipped: both require a live WordPress + MySQL instance (a real REST request, and
      activate/deactivate/reactivate through wp-admin). Left for manual QA before release.
