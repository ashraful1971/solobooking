## Context

WordPress core's personal-data tools call registered exporters/erasers with `(string $email,
int $page)` and expect a specific return shape: exporters return `['data' => [...], 'done' =>
bool]` where each data item has `group_id`, `group_label`, `item_id`, and `data` (an array of
`{name, value}` pairs); erasers return `['items_removed' => bool, 'items_retained' => bool,
'messages' => [...], 'done' => bool]`. Both are registered via the `wp_privacy_personal_data_exporters`
/ `wp_privacy_personal_data_erasers` filters. `wp_add_privacy_policy_content()` registers
suggested policy text shown on Settings → Privacy. Solo Booking has no existing lookup of
bookings by customer email as a named scope — `classes/App/Models/Booking.php` currently only
has `getBookedSlotsForMonth()` and `isBooked()`.

## Goals / Non-Goals

**Goals:**
- Register with all three of WordPress's privacy hooks (export, erase, policy content).
- Preserve the business owner's legitimate need for historical booking/revenue records after a
  customer requests erasure.

**Non-Goals:**
- Not building a custom-branded privacy UI — this uses core's existing Tools screens as-is.
- Not touching `Payment` records' retention — payment/financial records typically have separate,
  longer legal retention requirements than marketing/contact data; this change scopes erasure to
  the customer-identifying fields on `Booking` only, and explicitly does not delete `Payment`
  rows (a business's accounting records should not disappear because a customer requested
  erasure of their contact details).

## Decisions

**Decision: anonymize rather than delete on erasure.** Replace `name` with a fixed placeholder
(e.g. "Erased customer"), `email`/`phone` with empty strings, and `description` with an empty
string — but keep the booking row itself (service, date/time, status, amounts). Deleting the
row outright would corrupt the business's own scheduling history and revenue reporting (the
dashboard's trend/stat queries count bookings by date and status; a deleted row silently
changes historical numbers). Anonymizing satisfies "erase the customer's personal data" without
erasing the business's own operational record of a transaction having occurred — the same
pattern WooCommerce and most WordPress e-commerce/booking plugins use for orders.

**Decision: find bookings by exact `email` match, one page of (e.g.) 20 per core's pagination
callback**, matching the standard shape other plugins' exporters/erasers use. Add
`Booking::findByEmail(string $email, int $page, int $perPage = 20): array` as the query scope
both the exporter and the eraser call into, keeping the query in one place per the project's
"complex reusable queries live as static scope methods on the Model" convention.

**Decision: keep this as its own hook subscriber class** (e.g. `RegisterPrivacyHooks`) rather
than folding it into an existing one, since it's registered on `admin_init` or `init` — a
different hook than any existing subscriber — and is conceptually a distinct concern.

## Risks / Trade-offs

- [Risk] A customer with the same email across many bookings could make export/erasure slow at
  scale. → Mitigation: use core's built-in pagination (`$page` parameter) rather than fetching
  everything in one call, as the API is designed for.
- [Risk] Anonymizing instead of deleting means a determined observer with database access could
  still see *that* a booking existed at a given date/time for a given service, just not who made
  it. → This is the intended, standard trade-off for erasure-with-business-record-retention; not
  mitigated further, and consistent with how core's own erasure guidance treats order records.
