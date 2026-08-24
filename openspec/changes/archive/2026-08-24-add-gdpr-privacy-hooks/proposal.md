## Why

Every booking stores a customer's name, phone number, email address, and an optional free-text
message (`classes/Migrations/CreateBookingsTable.php:25-28`) — genuine personal data under
GDPR and similar regimes. WordPress has had a built-in personal-data export/erasure framework
since 4.9.6 (`wp_privacy_personal_data_exporters` / `wp_privacy_personal_data_erasers`,
surfaced in Tools → Export/Erase Personal Data), and any plugin storing personal data is
expected to register with it. Solo Booking currently has no exporter, no eraser, and no privacy
-policy content hook. This is both a real compliance gap for site operators using the plugin in
GDPR-applicable jurisdictions and a gap a WordPress.org reviewer checks for.

## What Changes

- A personal-data exporter is registered that, given an email address, returns that customer's
  booking history (service, date/time, status, the name/phone/email/message they submitted) in
  the format the core Tools → Export Personal Data screen expects.
- A personal-data eraser is registered that, given an email address, either deletes or
  anonymizes (see design.md for which, and why) that customer's booking records via the Tools →
  Erase Personal Data screen.
- A short block of suggested privacy-policy content is registered via
  `wp_add_privacy_policy_content()`, describing what personal data the plugin collects and why,
  for site owners to include in their site's privacy policy.

## Capabilities

### New Capabilities
- `privacy-compliance`: the plugin's integration with WordPress's personal-data export/erasure
  framework for the customer data it stores.

## Impact

- A new hook subscriber under `classes/Hooks/Actions/` (matching the project's existing
  `BaseHook`-based pattern) registering the exporter/eraser/policy-content callbacks
- `classes/App/Models/Booking.php` (a query scope to find bookings by customer email, if one
  doesn't already exist)
- `solo-booking.php` (register the new hook subscriber alongside the existing ones in
  `with_hooks([...])`)
