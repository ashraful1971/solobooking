## Why

An independent pre-release review found defects that charge customers without confirming their
booking, hide paid conflicts from the owner, skew time-based jobs on non-UTC database servers,
and let one site's or one client's data affect another.

## What Changes

- Card is offered only when both Stripe keys and the webhook secret are set; the admin badge says what is missing.
- A paid booking that cannot be approved emails the owner (refund in Stripe) and the customer (apology, book again).
- `created_at` / `updated_at` of bookings and payments are written in UTC by the models.
- The PaymentIntent id is stored at creation and must match in the webhook; intents and idempotency keys carry a per-site id.
- Webhook: partial refunds keep the payment completed and record the refunded amount (dashboard revenue nets it out); cancelled bookings are never re-approved, expired ones may be; an owner-approved booking still records a later card payment; duplicate deliveries are resolved inside the booking lock.
- Changing a booking's service no longer sets `paid_amount`.
- Expiry applies only to bookings holding a pending Stripe payment; the admin drawer no longer offers "Pending" for other bookings.
- Rate limiting reads the right-most `X-Forwarded-For` entry behind a trusted proxy.
- No customer cancellation email for a booking that already started; the owner's self-cancel email mentions a paid deposit.
- Stripe minimum charge (50 minor units) enforced on booking-type save and at booking time.
- Uninstall removes the plugin's log directory; ICS description is translatable and keeps line breaks.

## Impact

`classes/App/Services/{PaymentSettings,StripeWebhookHandler,Stripe,PaymentProcessor,BookingService,BookingMailer,DashboardService,OptionService}.php`,
`classes/App/Models/{Model,Booking,Payment}.php`, `classes/Core/QueryBuilder.php`,
`classes/Hooks/Actions/{ExpirePendingBookings,SendPaymentConflictNotification}.php`,
`classes/App/Http/{Middlewares/RateLimitMiddleware,Requests/BookingTypeRequest,Controllers/OptionController}.php`,
`classes/Support/Ics.php`, `uninstall.php`, settings Payments panel, booking drawer.
`/options` gains `has_stripe_webhook_secret`.
