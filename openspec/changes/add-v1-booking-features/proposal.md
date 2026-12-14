## Why

A v1 booking plugin must let customers manage their own booking, tell them what is happening
by email, let the owner take walk-in and phone bookings, and guide a new owner to a working
booking page. None of that exists yet.

## What Changes

- Customer self-service: an unguessable manage link per booking; view and cancel through public
  endpoints, with an owner-set cancellation cutoff and an on/off switch.
- Notifications: manage link in the confirmation; cancellation, reschedule and reminder emails
  to the customer; cancellation alert to the owner; times in business and customer zones.
- Reminder cron, idempotent, once per booking, `reminder_hours` before the start (0 = off).
- Admin: New Booking (paid or unpaid, optional customer email), Mark as paid, and a
  non-rate-limited slot endpoint. Booking JSON carries its payment.
- Setup checklist flags on the dashboard and a one-click booking page.
- Settings: `reminder_hours`, `allow_customer_cancel`, `cancel_cutoff_hours`.
- Public GET rate limits raised; users with `manage_options` bypass them.
- User-facing "Booking Types" becomes "Services"; menu "Options" becomes "Settings".
- **BREAKING (admin API):** a booking created by the admin is `approved` (it was `pending`,
  which the 30-minute pending sweep would have expired) and `paid_amount` is 0 until the
  payment is marked received.

## Impact

- New: `ManageLinks`, `CustomerBookingService`, `ReminderService`, `BookingPage`, `SetupService`,
  `SelfServiceSettings`, hooks `SendCancellationNotification`, `SendRescheduleNotification`,
  `SendBookingReminders`, migration `AddBookingSelfServiceColumns` (`manage_seed`,
  `reminder_sent_at`), email template `booking_update`.
- Changed: `BookingService`, `BookingMailer`, `BookingController`, `DashboardService`,
  `OptionService`, rate-limit middlewares, `routes/api.php`, `uninstall.php`, plugin version 1.1.0
  (so existing sites run the migration).
