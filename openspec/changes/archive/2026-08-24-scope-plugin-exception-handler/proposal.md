## Why

`Application::__construct()` calls PHP's global `set_exception_handler(array($this,
'exception_handler'))` (`classes/Core/Application.php:75`) unconditionally, and the
`Application` singleton is constructed on every single page load as soon as the plugin file
loads (`solo-booking.php:87`) — not scoped to REST requests, admin screens, or any other
boundary specific to this plugin. From that point on, any uncaught exception anywhere on the
site — in WordPress core, in a theme, or in a completely unrelated plugin — is intercepted by
Solo Booking's handler, which either sends a generic JSON 500 (if `REST_REQUEST` is true,
regardless of which REST namespace) or echoes a generic message and calls `exit` (otherwise:
`Application.php:113-129`). This is treated as hijacking behavior a plugin isn't supposed to
own, and is the kind of thing a WordPress.org reviewer flags by hand. It also means that if
Solo Booking's own REST error handling ever needs it (see Impact), losing this safety net must
be accounted for rather than simply deleted.

## What Changes

- The global `set_exception_handler()` call is removed from `Application::__construct()`.
  Uncaught errors from other plugins, themes, or core are no longer intercepted or altered by
  Solo Booking.
- Solo Booking's own REST route dispatch (`Route::resolve_route()`) already catches `Exception`
  and converts it to a clean JSON error response via `ApiExceptionHandler`
  (`classes/Core/Route.php:401-404`); this is broadened to catch `\Throwable` so an uncaught
  `Error` (e.g. `TypeError`) inside a Solo Booking controller still produces a clean JSON error
  response instead of a raw PHP fatal — without relying on a global handler to provide that
  safety net.
- Non-REST contexts specific to this plugin (activation, migrations) are unaffected:
  `maybe_upgrade()` already wraps migration runs in its own local `try/catch(\Throwable)`
  (`Application.php:154-159`) independent of the global handler. Errors during the one-time
  `activate()` hook are left to WordPress's own standard fatal-error-during-activation handling
  (the same behavior every other plugin gets), rather than this plugin's generic message.

## Capabilities

### New Capabilities
- `error-handling`: the contract for how Solo Booking handles uncaught errors within its own
  request paths (REST API), and the explicit boundary that it does not intercept errors outside
  its own code.

## Impact

- `classes/Core/Application.php` (remove `set_exception_handler` call and the
  `exception_handler()` method, or repurpose it only as the internal helper `resolve_route()`
  calls into for REST error formatting — implementation detail for tasks.md)
- `classes/Core/Route.php` (`resolve_route()` catch type broadened to `\Throwable`)
