## ADDED Requirements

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
