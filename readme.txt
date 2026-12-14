=== Solo Booking ===
Contributors: ashraful
Tags: booking, appointments, scheduling, calendar, stripe
Requires at least: 6.2
Tested up to: 7.2
Requires PHP: 7.4
Stable tag: 1.0.0
License: GPL-2.0-or-later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Let clients book and pay you online. A simple appointment booking plugin for coaches, consultants, therapists, tutors and other solo professionals.

== Description ==

Stop trading emails to find a time. Solo Booking lets your clients pick a slot from your real availability, pay a deposit or the full price, and get a confirmation, while you get on with your work.

Built for one-person businesses: coaches, consultants, therapists, tutors, photographers, freelancers. No staff scheduling, no add-ons to buy, nothing you will never use.

* **Services** — set a duration, price, buffer time and an optional deposit (fixed amount or percentage) for each thing you offer.
* **Your hours, your rules** — weekly availability, minimum notice, and how far ahead clients can book.
* **Time off** — block holidays and vacation days, or set custom hours for a single date.
* **Get paid** — take cards with Stripe or accept cash. Collect a deposit or the full amount.
* **No double bookings** — a slot can only be taken once, even if two clients click at the same moment.
* **Timezone-safe** — bookings are stored in UTC alongside your local time, with correct daylight-saving handling.
* **Email notifications** — you and your client are emailed when a booking is made.
* **Embed anywhere** — add the `[solo-booking]` shortcode to any page.

The booking form is rendered in an isolated Shadow DOM, so your theme's styles never break it.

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

= Do I need Stripe? =

No. You can accept cash only and no customer data is sent to any external service. Add Stripe keys under **Settings → Payments** only if you want to take card payments.

= Can clients pay a deposit instead of the full price? =

Yes. Each service can require a fixed-amount or percentage deposit, the full price, or no payment at all.

= Can I take bookings for more than one service? =

Yes. Create as many services as you like, each with its own duration, price and deposit.

= How do I show the booking form on my site? =

Add the `[solo-booking]` shortcode to any page or post.

= Can I block holidays and days off? =

Yes. Block whole days or set custom hours for an individual date under **Settings → Availability**.

= Does it handle timezones correctly? =

Yes. Times are stored in UTC and in your business timezone, and slots that do not exist because of a daylight-saving change are never offered.

= Can two clients book the same time? =

No. A slot is reserved the moment a client starts to book it, so it cannot be taken twice.

= Is it translatable? =

Yes. All text uses the `solo-booking` text domain.

== Screenshots ==

1. The customer booking form: pick a service, a date and a time.
2. Checking out with a card payment powered by Stripe.
3. The bookings list in the admin dashboard.
4. Setting up a service with price, duration and deposit.
5. Weekly availability and time off settings.

== Changelog ==

= 1.0.0 =
* Initial release: services, weekly availability, blocked dates, deposits, Stripe and cash payments, email notifications, and the `[solo-booking]` shortcode.
* Fix: cash bookings are now approved immediately instead of being marked pending and expired after 24 hours, and are recorded as a payment on the Payments screen.
* Added a Third Party Services disclosure for Stripe.

== Upgrade Notice ==

= 1.0.0 =
First public release.
