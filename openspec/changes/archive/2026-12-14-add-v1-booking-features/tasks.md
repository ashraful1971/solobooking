## 1. Data and settings
- [x] 1.1 Migration `AddBookingSelfServiceColumns` (up/down), seeded defaults, version 1.1.0
- [x] 1.2 Option keys `reminder_hours`, `allow_customer_cancel`, `cancel_cutoff_hours` with clamping

## 2. Customer self-service
- [x] 2.1 `ManageLinks` token (random seed + keyed HMAC), `BookingPage`
- [x] 2.2 `GET /manage/{token}`, `POST /manage/{token}/cancel` with rate limits and nonce
- [x] 2.3 Shortcode records the booking page

## 3. Emails and reminders
- [x] 3.1 Confirmation link and zones; cancellation, reschedule, reminder, owner alert
- [x] 3.2 Reminder cron, scheduling, deactivation and uninstall cleanup

## 4. Admin
- [x] 4.1 Admin create (paid/unpaid, notify), approved by default
- [x] 4.2 `mark_paid`, `payment` in booking JSON
- [x] 4.3 `GET /admin/slots`, rate-limit bypass and higher GET limits
- [x] 4.4 Setup flags and `POST /setup/booking_page`
- [x] 4.5 "Services" / "Settings" labels

## 5. Verification
- [x] 5.1 Integration tests for each endpoint and behaviour
- [x] 5.2 Smoke: book, fetch manage, cancel on the local site
- [ ] 5.3 Real email delivery (not verifiable offline)
