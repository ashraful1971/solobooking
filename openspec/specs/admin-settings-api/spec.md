# admin-settings-api Specification

## Purpose

TBD - created by archiving change laravel-style-core. Update Purpose after archive.

## Requirements

### Requirement: Only known settings are writable
The options endpoint SHALL store only the keys in the service's allowed list and ignore the rest;
secrets stay write-only.

#### Scenario: Unknown key
- **WHEN** a request posts `currency` and `evil_key`
- **THEN** `currency` is stored and `evil_key` is not

### Requirement: Payments are read-only
The API SHALL NOT offer deletion, creation or modification of payments; `GET payments`, `GET payments/summary` and `GET payments/export` are read-only, and the only owner action on a payment is the booking's Mark as paid.

#### Scenario: Delete attempt
- **WHEN** `DELETE /payments/1` is requested
- **THEN** the route does not exist (404)

#### Scenario: No write verbs
- **WHEN** `POST /payments`, `PUT /payments/1` or `POST /payments/summary` is requested
- **THEN** the route does not exist (404)

### Requirement: Settings are validated before anything is stored
`POST options` SHALL validate every provided key before writing any option. When a value is
invalid it SHALL answer 422 with `message` (the first error) and `errors` mapping each invalid key
to its message, and SHALL store none of the posted keys. Rules: `form_design` is `coast`, `bloom`
or `tempo`; `timezone_mode` is `business` or `customer`; `admin_email` and `reply_to_email` are
empty or valid email addresses; `redirect_url` is empty or a full http(s) link on the site's host.

#### Scenario: Invalid design rejects the whole request
- **WHEN** an admin posts `{ "bio": "New", "form_design": "neon" }`
- **THEN** the response is 422 with `errors.form_design` "Choose one of the available form designs." and neither `bio` nor `form_design` changed

#### Scenario: Several invalid keys
- **WHEN** an admin posts an invalid `reply_to_email` and an off-site `redirect_url`
- **THEN** the 422 `errors` object has both keys

#### Scenario: Valid design stored
- **WHEN** an admin posts `{ "form_design": "Tempo " }`
- **THEN** the response is 200 and the stored `form_design` is 'tempo'

#### Scenario: Empty emails allowed
- **WHEN** an admin posts `{ "reply_to_email": "" }`
- **THEN** the response is 200 and the stored value is empty

#### Scenario: Other validation errors keep their shape
- **WHEN** `POST schedule_exceptions` is sent with an end before the start
- **THEN** the response is 422 with the existing message and an empty `errors` object

### Requirement: Options response exposes email placeholders
`GET options` SHALL include `email_placeholders`, the placeholder names the email templates
replace (`customer_name`, `service`, `business_name`, `date_time`), from the same server constant
the mailer uses.

#### Scenario: Placeholders listed
- **WHEN** an admin fetches `GET options`
- **THEN** `email_placeholders` equals `["customer_name","service","business_name","date_time"]` and every name is a key the mailer replaces

### Requirement: Settings endpoints require an admin
`GET options`, `POST options` and the `schedule_exceptions` endpoints SHALL answer 403 to
anonymous requests and to logged-in users without `manage_options`, and change nothing.

#### Scenario: Anonymous read
- **WHEN** a logged-out request fetches `GET options`
- **THEN** the response is 403

#### Scenario: Subscriber posts options
- **WHEN** a subscriber with a valid REST nonce posts `{ "form_design": "bloom" }`
- **THEN** the response is 403 and the option is unchanged

### Requirement: Options response reports Stripe connection status
`GET /options` SHALL include a `stripe` object computed on the server with booleans `publishable_key_set`, `secret_key_set`, `webhook_secret_set`, `mode_mismatch`, `ready` (equal to whether card payments are offered), `webhook_url_secure`, plus `mode` (`test`, `live` or `null`), `webhook_url` and `webhook_events`. It SHALL NOT include any secret value or fragment, and `has_stripe_secret` / `has_stripe_webhook_secret` SHALL remain.

#### Scenario: Mode derivation
- **WHEN** the secret key is saved
- **THEN** `mode` comes from its prefix (`sk_`/`rk_` + `test_`/`live_`), else from the publishable key prefix, and `mode_mismatch` is true only when both modes are known and differ

#### Scenario: Nothing configured
- **WHEN** an administrator requests `GET /options` with no Stripe options saved
- **THEN** the three `*_set` flags are false, `mode` is null, `ready` is false and `webhook_url` ends with `/solo-booking/v1/stripe/webhook`

#### Scenario: Fully configured test keys
- **WHEN** `pk_test_…`, `sk_test_…` and `whsec_…` are saved
- **THEN** the flags are true, `mode` is `test`, `mode_mismatch` is false and `ready` is true

#### Scenario: Mismatched modes
- **WHEN** the publishable key is `pk_live_…` and the secret key `sk_test_…`
- **THEN** `mode_mismatch` is true, `mode` is `test` and `ready` is false even with all three keys saved, because card payments would fail; `PaymentSettings::acceptsCard()` is false too, so the visitor form offers no card option

#### Scenario: Restricted key prefix
- **WHEN** the secret key starts `rk_live_`
- **THEN** `mode` is `live`

#### Scenario: No secret leakage
- **WHEN** the serialized `GET /options` response is searched for the saved secret key and webhook secret strings or any 6-character fragment of them
- **THEN** none is found

#### Scenario: Authentication
- **WHEN** an unauthenticated or non-administrator request calls `GET /options`
- **THEN** it is rejected as before and no `stripe` object is returned

### Requirement: Stripe key shape is validated on save
`POST /options` SHALL trim and reject with 422 any non-empty Stripe key with the wrong shape: publishable `pk_(test|live)_…`, secret `(sk|rk)_(test|live)_…`, webhook `whsec_…`. The message SHALL name the expected prefix and SHALL NOT echo the value. Empty secrets SHALL still be ignored.

#### Scenario: Secret in the publishable field
- **WHEN** `stripe_publishable_key` is `sk_test_abc123`
- **THEN** the response is 422, the message mentions `pk_test_` and `pk_live_`, does not contain `abc123`, and no Stripe option changed

#### Scenario: Surrounding whitespace
- **WHEN** `stripe_secret_key` is `"  sk_test_abc123 \n"`
- **THEN** it is saved as `sk_test_abc123`

#### Scenario: Empty secret keeps the saved one
- **WHEN** `stripe_secret_key` is `""`
- **THEN** the response is successful and the saved secret key is unchanged

#### Scenario: Atomic rejection
- **WHEN** a request carries one invalid Stripe key and an unrelated valid option
- **THEN** it is rejected with 422 and neither is saved

### Requirement: Check Stripe connection endpoint
`POST /stripe/check` SHALL be administrator-only, accept no key material, and verify the saved secret key by retrieving the balance from Stripe with a 10 second timeout. It SHALL respond 200 with `data` `{ ok, mode, error, message }` where `error` is `null` or one of `missing_keys`, `invalid_key`, `permission`, `network`, `unexpected` and `message` is a fixed translated sentence.

#### Scenario: Valid key
- **WHEN** an administrator posts to `/stripe/check` and Stripe answers the balance request
- **THEN** the response is 200 with `ok` true, `error` null and `mode` taken from the Stripe response

#### Scenario: Missing key
- **WHEN** no secret key is saved
- **THEN** the response is 200 with `ok` false, `error` `missing_keys` and no request is made to Stripe

#### Scenario: Rejected key
- **WHEN** Stripe answers an authentication error
- **THEN** `ok` is false, `error` is `invalid_key` and `message` is "Stripe rejected the saved secret key. Check it in your Stripe dashboard and save it again."

#### Scenario: Key lacks permission
- **WHEN** Stripe answers a permission error (restricted key without balance access)
- **THEN** `ok` is false, `error` is `permission` and the message says card payments may still work if the key can create payments

#### Scenario: Stripe unreachable
- **WHEN** the connection to Stripe fails or times out
- **THEN** `ok` is false, `error` is `network` and the response is returned within 12 seconds

#### Scenario: Authentication
- **WHEN** an anonymous visitor or a user without `manage_options` posts to `/stripe/check`
- **THEN** the request is rejected and Stripe is not called

### Requirement: Check Stripe connection is rate limited
`POST /stripe/check` SHALL accept at most 6 requests per minute per user and answer 429 with code `too_many_requests` beyond that, without calling Stripe.

#### Scenario: Throttle
- **WHEN** one administrator posts seven times within a minute
- **THEN** the seventh response is 429 with code `too_many_requests` and Stripe is not called for it

### Requirement: Disconnect Stripe endpoint
`DELETE /stripe/connection` SHALL remove the saved publishable key, secret key and webhook signing secret, for administrators only, and SHALL respond 200. Existing bookings and payments SHALL be unaffected.

#### Scenario: Disconnect
- **WHEN** an administrator calls `DELETE /stripe/connection`
- **THEN** the three options are removed, `GET /options` reports `ready` false, and existing payment rows are unchanged

#### Scenario: Authentication
- **WHEN** an unauthenticated request calls it
- **THEN** it is rejected and the options remain

### Requirement: Only supported currencies can be saved
`POST options` SHALL accept `currency` only from the supported two-decimal list (USD, EUR, GBP, AUD, CAD, CHF, INR), stored upper-case, and SHALL reject any other new value with a `currency` field error without storing anything.

#### Scenario: Zero-decimal currency
- **WHEN** an admin posts `currency=JPY` together with another setting
- **THEN** the response is a validation error on `currency` and neither value is stored

#### Scenario: Supported in lower case
- **WHEN** an admin posts `currency=eur`
- **THEN** `EUR` is stored

#### Scenario: Unchanged legacy value
- **WHEN** an unsupported currency is already stored and the same value is posted with other settings
- **THEN** the other settings are saved

### Requirement: Changing the timezone keeps the calendar correct
Saving a different `business_timezone` SHALL, in one step, keep the instant of every booking that has not ended and update its local time and zone, and keep the local date and hours of time off and custom hours that have not ended. Bookings and time off that have ended SHALL NOT change.

#### Scenario: Upcoming booking
- **WHEN** a booking is at 15:00 in New York and the timezone is changed to Los Angeles
- **THEN** its UTC time is unchanged, its local time is 12:00, and the slot picker does not offer 12:00

#### Scenario: Day off
- **WHEN** 25 December is a day off in New York and the timezone is changed to Los Angeles
- **THEN** the whole of 25 December in Los Angeles is off, and no other day

#### Scenario: Past booking
- **WHEN** the timezone is changed after a booking has ended
- **THEN** that booking keeps its local time and zone

#### Scenario: The update fails
- **WHEN** updating the bookings fails
- **THEN** the timezone setting and all bookings stay as they were and the request reports an error
