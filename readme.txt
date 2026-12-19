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
* **Get paid** — take cards with Stripe, or let clients pay cash at the appointment. Collect a deposit or the full amount, and mark cash as paid in one click.
* **No double bookings** — a slot can only be taken once, even if two clients click at the same moment.
* **Timezone-safe** — bookings are stored in UTC alongside your local time, with correct daylight-saving handling.
* **Emails that do the chasing** — confirmations, automatic reminders before the appointment, and updates when a booking is moved or cancelled.
* **Clients can cancel themselves** — every email has a manage link, with a cancellation cut-off you choose.
* **Book on behalf of clients** — add phone or walk-in bookings from your dashboard.
* **Your clients in one place** — see every client with their bookings, last and next visit, and how much they have paid.
* **Emails in your words** — change the subject and message of each client email, with placeholders like `{customer_name}`.
* **Export to CSV** — download your bookings for taxes, backups or a spreadsheet.
* **Set up in minutes** — a Get started checklist walks you through your first service, your hours and a one-click booking page.
* **Embed anywhere** — add the Booking form block, or the `[solo-booking]` shortcode, to any page.

The booking form is rendered in an isolated Shadow DOM, so your theme's styles never break it.

= Third Party Services =

If you enable Stripe as a payment option, Solo Booking uses [Stripe](https://stripe.com) to process card payments. When a customer pays by card, their payment and billing details are sent directly to Stripe to process the charge — Solo Booking itself never receives or stores card numbers. Stripe's handling of this data is governed by their [Terms of Service](https://stripe.com/legal) and [Privacy Policy](https://stripe.com/privacy). If you only accept cash, no customer data is ever sent to Stripe.

== Installation ==

1. Upload the plugin to `/wp-content/plugins/solo-booking` (or install through the Plugins screen).
2. Activate it through the **Plugins** screen in WordPress.
3. Open **Solo Booking** in the admin menu and set your timezone, availability, and payment details under **Settings**.
4. Follow the **Get started** checklist on the dashboard: add a service, set your hours, and publish your booking page with one click.
5. Or add the Booking form block (or the `[solo-booking]` shortcode) to any page yourself.

For card payments, add your Stripe keys under **Settings → Payments**, and set the webhook endpoint URL shown there in your Stripe dashboard.

== Frequently Asked Questions ==

= Do I need Stripe? =

No. You can accept cash only and no customer data is sent to any external service. Add Stripe keys under **Settings → Payments** only if you want to take card payments.

= Can clients pay a deposit instead of the full price? =

Yes. Each service can require a fixed-amount or percentage deposit, the full price, or no payment at all.

= Can I take bookings for more than one service? =

Yes. Create as many services as you like, each with its own duration, price and deposit.

= How do I show the booking form on my site? =

Add the Booking form block to any page or post, or use the `[solo-booking]` shortcode.

= Can I block holidays and days off? =

Yes. Block whole days or set custom hours for an individual date under **Settings → Availability**.

= Does it handle timezones correctly? =

Yes. Times are stored in UTC and in your business timezone, and slots that do not exist because of a daylight-saving change are never offered.

= Can two clients book the same time? =

No. A slot is reserved the moment a client starts to book it, so it cannot be taken twice.

= Can clients cancel or get reminders? =

Yes. Every confirmation email includes a link where the client can cancel up to a cut-off you choose (or you can turn self-cancellation off). Reminder emails go out automatically before each appointment; choose the timing under **Settings → Notifications**.

= What happens if a card payment fails or is abandoned? =

The slot is held for 30 minutes while the client pays. If they don't finish, the slot is released automatically.

= Is it translatable? =

Yes. All text uses the `solo-booking` text domain.

== Screenshots ==

1. The customer booking form: pick a service, a date and a time.
2. The booking form on a phone.
3. Your dashboard with the Get started checklist.
4. The bookings list.
5. Setting up a service with price, duration and deposit.
6. Weekly availability and time off settings.

== Credits ==

Solo Booking bundles these fonts, each under the SIL Open Font License 1.1 (licence texts ship in build/fonts/):

* Inter by The Inter Project Authors — https://github.com/rsms/inter
* Literata by The Literata Project Authors — https://github.com/googlefonts/literata
* Cardo by David J. Perry — https://scholarsfonts.net/cardofnt.html

== Changelog ==

= 1.0.0 =
* Initial release: services with deposits, weekly availability and time off, Stripe and pay-at-appointment cash, confirmation/reminder/cancellation emails, client self-cancellation links, admin bookings, a clients list, editable client emails, CSV export of bookings, and a Booking form block plus the `[solo-booking]` shortcode.

== Upgrade Notice ==

= 1.0.0 =
First public release.
