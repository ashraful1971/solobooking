# security-hardening Specification

## Purpose
Defines defense-in-depth requirements for how Solo Booking handles configured secrets and its
own log files, independent of any specific known exploit path.

## Requirements

### Requirement: Secret options are never returned in plaintext by any route
No REST route SHALL return the plaintext value of a secret option (`stripe_secret_key`,
`stripe_webhook_secret`), regardless of which endpoint is used to request it.

#### Scenario: Fetching a secret option by id
- **WHEN** an authenticated admin request fetches a single option by id
      (`GET /options/{id}`) and that option is `stripe_secret_key` or `stripe_webhook_secret`
- **THEN** the returned value is blank/masked, consistent with how the options list endpoint
  already behaves

#### Scenario: Fetching a non-secret option by id
- **WHEN** an authenticated admin request fetches a single option by id that is not a secret
  option
- **THEN** the returned value is unchanged from current behavior

### Requirement: Plugin log files are not directly fetchable over HTTP
The plugin's log directory SHALL be protected against direct HTTP access to its log file,
using both a server-level access rule where the hosting environment supports it and a
filename that cannot be trivially guessed.

#### Scenario: Direct request to the log file on Apache/LiteSpeed
- **WHEN** a direct HTTP request is made for the plugin's log file path on a host that honors
  `.htaccess`
- **THEN** the server denies the request rather than returning the file's contents

#### Scenario: Log filename is not a fixed, guessable name
- **WHEN** the plugin's log directory is listed or inspected
- **THEN** the log file's name includes a per-install random component, not a fixed name like
  `error.log`

### Requirement: Forwarded client IP is the proxy-appended entry
Behind `SOLO_BOOKING_TRUSTED_PROXY`, rate limiting SHALL use the right-most `X-Forwarded-For` entry.

#### Scenario: Spoofed header
- **WHEN** a client sends `X-Forwarded-For: 1.2.3.4` and the proxy appends the real address
- **THEN** the real address is rate limited

### Requirement: Stripe connection check never discloses secrets
The connection check, its logging and its error messages SHALL NOT contain the secret key, the webhook secret or any fragment of them. Provider error text (which may quote a masked key) SHALL NOT be returned or logged; only the exception class name and HTTP status MAY be logged.

#### Scenario: Provider message quotes the key
- **WHEN** Stripe answers "Invalid API Key provided: sk_test_****abcd"
- **THEN** the response `message` is the fixed sentence for `invalid_key` and neither the response nor the plugin log contains `sk_test_` followed by any characters from the saved key, nor "abcd"

#### Scenario: Secrets are not stored in the browser
- **WHEN** the owner saves keys in the Set up Stripe dialog and then inspects `localStorage`, `sessionStorage`, the URL and the TanStack Query cache
- **THEN** none contains the secret key or webhook secret values
