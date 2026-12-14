## Why
Solo professionals need to book clients in themselves, let clients cancel without phoning, and be
guided through first-time setup. The backend now exposes the APIs (manage token, admin slots, mark
paid, setup status); the UI must use them with zero documentation needed.

## What Changes
- Customer Manage view: the booking page with `?sb_manage=<token>` shows the appointment and a
  confirm-then-cancel flow instead of the booking form.
- Customer form recovers from a slot taken by someone else: refetches slots, clears the choice.
- Admin New Booking drawer (Dashboard and Bookings), payment status and Mark as paid in the booking drawer.
- Admin uses `booking_types` and `admin/slots` instead of the public rate-limited endpoints.
- Dashboard "Get started" checklist with one-click booking page creation.
- Settings > Notifications: reminder timing, allow cancelling, cancel cut-off.
- User-facing "Booking Types" becomes "Services" (code and routes unchanged).
- Types follow the real JSON (ints, bools); one global `soloBooking` config type.

## Impact
`ui/src` only. Specs: customer-booking-form, admin-bookings, admin-dashboard, admin-settings.
