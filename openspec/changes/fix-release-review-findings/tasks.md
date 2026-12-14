## 1. Payments and webhook
- [x] 1.1 Card requires webhook secret; admin badge lists missing settings
- [x] 1.2 Payment conflict emails (hook, mailer, templates)
- [x] 1.3 Store PaymentIntent id, site-unique metadata and idempotency key
- [x] 1.4 Partial refunds, cancelled/expired/approved handling, lock-scoped duplicate check
- [x] 1.5 Stripe minimum charge on type save and at booking time

## 2. Data and jobs
- [x] 2.1 UTC timestamps from models; non-UTC session test
- [x] 2.2 Expiry restricted to pending Stripe payments; drawer hides Pending
- [x] 2.3 `paid_amount` untouched on service change; dashboard nets refunds

## 3. Small fixes
- [x] 3.1 Right-most `X-Forwarded-For`
- [x] 3.2 No past-booking customer cancellation email; owner deposit note
- [x] 3.3 Uninstall log directory; translatable ICS description with escaped line breaks

## 4. Re-review follow-ups
- [x] 4.1 Revenue grouped by `paid_at` (stored in payment data), unaffected by later refunds
- [x] 4.2 Ignore refunds without a payment intent
- [x] 4.3 Conflict emails cover cancelled bookings; owner-approved booking gets a receipt when the card payment lands
