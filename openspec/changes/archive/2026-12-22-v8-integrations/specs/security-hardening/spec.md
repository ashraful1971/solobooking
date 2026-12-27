## ADDED Requirements

### Requirement: Stripe connection check never discloses secrets
The connection check, its logging and its error messages SHALL NOT contain the secret key, the webhook secret or any fragment of them. Provider error text (which may quote a masked key) SHALL NOT be returned or logged; only the exception class name and HTTP status MAY be logged.

#### Scenario: Provider message quotes the key
- **WHEN** Stripe answers "Invalid API Key provided: sk_test_****abcd"
- **THEN** the response `message` is the fixed sentence for `invalid_key` and neither the response nor the plugin log contains `sk_test_` followed by any characters from the saved key, nor "abcd"

#### Scenario: Secrets are not stored in the browser
- **WHEN** the owner saves keys in the Set up Stripe dialog and then inspects `localStorage`, `sessionStorage`, the URL and the TanStack Query cache
- **THEN** none contains the secret key or webhook secret values
