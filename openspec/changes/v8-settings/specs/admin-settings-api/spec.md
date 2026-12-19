## ADDED Requirements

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
