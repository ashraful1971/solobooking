## 1. Test harness
- [x] 1.1 Integration suite (wp-phpunit, MySQL `wp_tests`), `composer test:integration`

## 2. Fixes (test first)
- [x] 2.1 Cash/card settings, pending cash payment, paid_amount = received; form flags
- [x] 2.2 Stripe `sb_booking_id` + amount/currency verification
- [x] 2.3 Generic 500 for internal errors
- [x] 2.4 Buffer time enforced on save and in offered slots
- [x] 2.5 Global slot-cache version and all invalidation points
- [x] 2.6 payment_failed keeps booking pending
- [x] 2.7 30-minute hold, 5-minute cron
- [x] 2.8 Booking type price/deposit validation
- [x] 2.9 QueryBuilder fixes
- [x] 2.10 `SOLO_BOOKING_TRUSTED_PROXY`
