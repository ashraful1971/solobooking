# error-handling Specification

## Purpose
Defines how Solo Booking handles uncaught errors within its own request paths, and the
explicit boundary that it must not alter error handling for requests or code outside its own
plugin.

## Requirements

### Requirement: The plugin does not install a global exception handler
Solo Booking SHALL NOT call `set_exception_handler()` (or any equivalent mechanism that
intercepts uncaught errors process-wide) at plugin load time or at any other point that would
affect requests, hooks, or code unrelated to Solo Booking's own REST endpoints or lifecycle
actions.

#### Scenario: Unrelated plugin's uncaught exception is unaffected
- **WHEN** a different, unrelated plugin throws an uncaught exception during a request where
  Solo Booking is also active
- **THEN** that exception is handled by WordPress/PHP's normal error handling, not intercepted
  or reformatted by Solo Booking

### Requirement: Solo Booking's own REST routes return a clean error response on any uncaught error
Any REST request routed through Solo Booking's own router SHALL return a well-formed JSON error
response — not a raw PHP fatal error — if the invoked controller throws an uncaught `Exception`
or `Error`.

#### Scenario: Controller throws a handled exception
- **WHEN** a Solo Booking REST controller throws an `Exception` with a valid HTTP status code
- **THEN** the response is a JSON body with that status code and the exception's message

#### Scenario: Controller throws an unexpected Error
- **WHEN** a Solo Booking REST controller triggers an uncaught `Error` (for example a
  `TypeError` from an unexpected null value)
- **THEN** the response is still a well-formed JSON error response with a 500 status, not a raw
  PHP fatal error page

### Requirement: Plugin lifecycle errors are handled locally, not via a global handler
Errors during Solo Booking's own migration/upgrade path SHALL be caught and logged locally,
without relying on a global exception handler.

#### Scenario: Migration failure during an upgrade
- **WHEN** a migration throws during `maybe_upgrade()`
- **THEN** the error is caught and logged by that method itself, and does not propagate as an
  uncaught exception
