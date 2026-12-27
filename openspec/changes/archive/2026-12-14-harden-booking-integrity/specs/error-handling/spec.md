## MODIFIED Requirements

### Requirement: Solo Booking's own REST routes return a clean error response on any uncaught error
Any REST request routed through Solo Booking's own router SHALL return a well-formed JSON error
response — not a raw PHP fatal error — if the invoked controller throws an uncaught `Exception`
or `Error`.

#### Scenario: Controller throws a handled exception
- **WHEN** a Solo Booking REST controller throws an `Exception` with a 4xx status code
- **THEN** the response is a JSON body with that status code and the exception's message

#### Scenario: Controller throws an unexpected Error
- **WHEN** a Solo Booking REST controller triggers an uncaught `Error` (for example a
  `TypeError` from an unexpected null value)
- **THEN** the response is still a well-formed JSON error response with a 500 status, not a raw
  PHP fatal error page

## ADDED Requirements

### Requirement: Internal error details are never returned to clients
The response message SHALL be the exception's own message only for a `ValidationException`
(422), a 4xx exception thrown deliberately by plugin code, or the 503 "server busy" lock
timeout. Every other failure SHALL return a generic translated 500 message and log the real
error.

#### Scenario: Database or SDK error
- **WHEN** a database error or a payment-SDK error reaches the router
- **THEN** the response is a 500 with a generic message containing none of the internal text
- **AND** the original message is written to the plugin log
