## 1. Remove the global handler

- [ ] 1.1 Remove the `set_exception_handler(array($this, 'exception_handler'))` call from
      `Application::__construct()` (`classes/Core/Application.php:75`). Verify by reading the
      diff.
- [ ] 1.2 Decide whether to delete `Application::exception_handler()` entirely or repurpose its
      formatting logic as a private helper called only from the REST error path (task 2) —
      either way, confirm no remaining caller invokes it as a global PHP error handler. Verify
      by grepping for `exception_handler` across `classes/`.

## 2. Keep REST error handling self-contained

- [ ] 2.1 Widen `ApiExceptionHandler::get_response()`'s parameter type from `Exception` to
      `\Throwable` (its body already only calls `getMessage()`/`getCode()`, both available on
      `Throwable`). Verify by reading the diff and confirming the method signature and its
      internal logic compile/typecheck.
- [ ] 2.2 Widen the `catch (Exception $exception)` in `Route::resolve_route()`
      (`classes/Core/Route.php:401`) to `catch (\Throwable $exception)`. Verify by reading the
      diff.
- [ ] 2.3 Confirm `Application::maybe_upgrade()`'s existing local `try/catch(\Throwable)`
      (`Application.php:154-159`) needs no changes — it's already self-contained. Verify by
      re-reading the method.

## 3. Tests

- [ ] 3.1 Add or update a test that triggers an `Error` (not just an `Exception`) from a mocked
      REST controller path and asserts a clean JSON 500 response is returned rather than an
      uncaught fatal. Verify: `composer test` passes.
- [ ] 3.2 Run the full suite: `composer test`.

## 4. Manual verification

- [ ] 4.1 Manually trigger a REST error path (e.g. the malformed-input case from
      `validate-public-booking-request`, if not yet applied, or any existing error path) and
      confirm the response is still a clean JSON error, matching current behavior, after the
      global handler is removed.
- [ ] 4.2 Confirm normal plugin activation still works end to end (activate/deactivate/re
      -activate) with no change in behavior for the success path.
