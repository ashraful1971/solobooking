## Manage token

Decision: the token is `<booking id>-<HMAC-SHA256(id|seed, wp_salt('auth'))>` (base64url), where
`seed` is 32 bytes from `random_bytes` stored per booking (`manage_seed`, hex, never serialised).
Verified with `hash_equals`.

Why not store a hash of a random token: every email about a booking (confirmation, reschedule,
reminder) must carry a working link, and a one-way hash cannot be turned back into the link.
Rotating the token on each send would silently kill the link in earlier emails. With the keyed
construction a database leak alone yields no usable link (the site salt lives in `wp-config.php`),
the link is stable, and nothing is logged. Trade-off: rotating the WordPress salts invalidates
outstanding links; customers can still reply to the email. Seeds are created lazily, so
bookings that predate the feature get a link when their next email is sent.

## Cancel rules

Cancelling needs `allow_customer_cancel`, status approved or pending, and now earlier than
start minus `cancel_cutoff_hours`. All failures are 422 with a translated message; an unknown
token is 404. The public nonce and a strict per-IP limit guard the POST.

## Reminder cron

Event `solo_booking_send_reminders` on the existing five-minute schedule (`sb_five_minutes`),
ensured on every `init` because sites upgrade without re-activating; cleared on deactivation
and uninstall. A sweep is serialised by a MySQL advisory lock. It selects approved bookings with
`reminder_sent_at IS NULL` starting within `reminder_hours`, skips bookings created inside that
window (the confirmation already covered it), stamps `reminder_sent_at` first and then emails
(at most once, never twice after a crash). Rescheduling clears the stamp.

## Emails

One `booking_update` template serves cancellation, reschedule, reminder and the owner alert;
confirmation keeps its own. Times are shown in the business zone and, when `customer_tz` differs,
the customer's. Reply-To is the business contact. Confirmation and reschedule attach an `.ics`.

## Admin bookings

Admin creation validates with `SlotService::assertBookable` (hours, notice, blocks) and the slot
guard (conflicts and buffers). `booking_created` carries a third argument
`{source: 'admin', notify_customer}` so the owner is not alerted about their own booking.
Mark as paid is refused for card payments (the webhook owns those) and for finished bookings.
