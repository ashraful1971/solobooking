=== Solo Booking ===
Contributors: ashraful
Tags: booking, appointments, scheduling, calendar, stripe
Requires at least: 6.2
Tested up to: 7.1
Requires PHP: 7.4
Stable tag: 1.0.0
License: GPL-2.0-or-later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

A friendly booking plugin for solo business owners — services, availability, deposits, and Stripe or cash payments.

== Description ==

Solo Booking is a focused appointment-booking plugin for one-person businesses: coaches, consultants, therapists, tutors, freelancers. It does the essentials well, without the bloat.

* **Services** — define booking types with a duration, price, buffer time, and an optional deposit (a fixed amount or a percentage).
* **Availability** — set your weekly hours, minimum notice, and how far ahead clients can book.
* **Time off** — block out holidays and vacation days, or set custom hours for a specific date.
* **Payments** — take a card payment with Stripe, or accept cash; collect a deposit or the full amount.
* **Timezone-safe** — every booking is stored in UTC alongside your local time, with correct handling of daylight-saving transitions.
* **Email notifications** — you and your client are emailed when a booking is made.
* **Embed anywhere** — drop the `[solo-booking]` shortcode on any page.

The customer booking form is rendered in an isolated Shadow DOM so it never clashes with your theme's styles.

= Third Party Services =

If you enable Stripe as a payment option, Solo Booking uses [Stripe](https://stripe.com) to process card payments. When a customer pays by card, their payment and billing details are sent directly to Stripe to process the charge — Solo Booking itself never receives or stores card numbers. Stripe's handling of this data is governed by their [Terms of Service](https://stripe.com/legal) and [Privacy Policy](https://stripe.com/privacy). If you only accept cash, no customer data is ever sent to Stripe.

== Installation ==

1. Upload the plugin to `/wp-content/plugins/solo-booking` (or install through the Plugins screen).
2. Activate it through the **Plugins** screen in WordPress.
3. Open **Solo Booking** in the admin menu and set your timezone, availability, and payment details under **Settings**.
4. Create one or more booking types.
5. Add the `[solo-booking]` shortcode to any page to show the booking form.

For card payments, add your Stripe keys under **Settings → Payments**, and set the webhook endpoint URL shown there in your Stripe dashboard.

== Frequently Asked Questions ==

= Can clients pay a deposit instead of the full price? =

Yes. Each service can require a fixed-amount or percentage deposit, or no payment at all.

= Does it handle timezones correctly? =

Yes. Times are stored in UTC and your business timezone, and the slot engine skips non-existent times around daylight-saving changes.

= Can I block specific dates? =

Yes — block whole days (holidays, vacation) or set custom hours for an individual date under **Settings → Availability**.

== Changelog ==

= 1.0.0 =
* Initial release: services, weekly availability, blocked dates, deposits, Stripe and cash payments, email notifications, and the `[solo-booking]` shortcode.
* Fix: cash bookings are now approved immediately instead of being marked pending and expired after 24 hours, and are recorded as a payment on the Payments screen.
* Added a Third Party Services disclosure for Stripe.
