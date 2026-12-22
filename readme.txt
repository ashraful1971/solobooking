=== Solo Booking ===
Contributors: ashraful
Tags: booking, appointments, scheduling, calendar, stripe
Requires at least: 6.2
Tested up to: 7.2
Requires PHP: 7.4
Stable tag: 1.1.0
License: GPL-2.0-or-later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Let clients book and pay you online. A simple appointment booking plugin for coaches, consultants, therapists, tutors and other solo professionals.

== Description ==

Stop trading emails to find a time. Solo Booking lets your clients pick a slot from your real availability, pay a deposit or the full price, and get a confirmation, while you get on with your work.

Built for one-person businesses: coaches, consultants, therapists, tutors, photographers, freelancers. No staff scheduling, no add-ons to buy, nothing you will never use.

* **A calm dashboard** — see who is next, the rest of today, your month at a glance, what needs your attention, and how many bookings and payments came in.
* **Services** — set a duration, price, buffer time and an optional deposit (fixed amount or percentage) for each thing you offer. Hide a service without losing it, or duplicate it as a draft.
* **Bookings by day** — an agenda for every day with a week timeline beside it; search, filter, reschedule, and add bookings with a slot picker that only offers free times.
* **Your hours, your rules** — weekly availability, minimum notice, and how far ahead clients can book.
* **Time off** — block holidays and vacation days, or set custom hours for a single date.
* **Get paid** — take cards with Stripe, or let clients pay cash at the appointment. Collect a deposit or the full amount, and mark cash as paid in one click.
* **Payments at a glance** — every payment with its client and booking, refunds made in Stripe, cash still to collect, and totals for any period.
* **Three booking form designs** — Coast, Bloom and Tempo. Pick one for the whole site, or a different one per page.
* **No double bookings** — a slot can only be taken once, even if two clients click at the same moment.
* **Timezone-safe** — bookings are stored in UTC alongside your local time, with correct daylight-saving handling.
* **Emails that do the chasing** — confirmations, automatic reminders before the appointment, and updates when a booking is moved or cancelled.
* **Clients can cancel themselves** — every email has a manage link, with a cancellation cut-off you choose.
* **Book on behalf of clients** — add phone or walk-in bookings from your dashboard.
* **Your clients in one place** — see every client with their bookings, last and next visit, and how much they have paid, and book them again in one click.
* **Emails in your words** — change the subject and message of each client email, with placeholders like `{customer_name}`.
* **Export to CSV** — download your bookings, clients or payments for taxes, backups or a spreadsheet.
* **Set up in minutes** — the dashboard walks you through your first service, your hours and a one-click booking page.
* **Embed anywhere** — add the Booking form block, or the `[solo-booking]` shortcode, to any page.

The booking form is rendered in an isolated Shadow DOM, so your theme's styles never break it.

= Third Party Services =

If you enable Stripe as a payment option, Solo Booking uses [Stripe](https://stripe.com) to process card payments. When a customer pays by card, their payment and billing details are sent directly to Stripe to process the charge — Solo Booking itself never receives or stores card numbers. Stripe's handling of this data is governed by their [Terms of Service](https://stripe.com/legal) and [Privacy Policy](https://stripe.com/privacy). If you only accept cash, no customer data is ever sent to Stripe.

== Installation ==

1. Upload the plugin to `/wp-content/plugins/solo-booking` (or install through the Plugins screen).
2. Activate it through the **Plugins** screen in WordPress.
3. Open **Solo Booking** in the admin menu. Under **Settings**, fill in your **Business profile** (name and time zone), your **Availability**, and **Payments**.
4. Follow the steps on the dashboard: add a service, set your hours, and publish your booking page with one click.
5. Or add the Booking form block (or the `[solo-booking]` shortcode) to any page yourself.

For card payments, open **Settings → Payments**, choose **Set up Stripe** and follow the steps (see the FAQ below).

== Frequently Asked Questions ==

= Do I need Stripe? =

No. You can accept cash only and no customer data is sent to any external service. Set up Stripe under **Settings → Payments** only if you want to take card payments.

= How do I set up Stripe? =

Open **Settings → Payments** and choose **Set up Stripe**, then paste your Stripe publishable and secret keys. In your Stripe dashboard, add a webhook endpoint with the webhook address shown there, listening to the `payment_intent.succeeded` and `charge.refunded` events, and paste its signing secret back into Solo Booking. Then use **Check connection**: it confirms your secret key works and whether it is in test or live mode. Saved keys are never shown again. Use test keys first and make a test booking before you switch to live keys.

= Which currencies are supported? =

US dollar (USD), euro (EUR), British pound (GBP), Australian dollar (AUD), Canadian dollar (CAD), Swiss franc (CHF) and Indian rupee (INR). Choose yours under **Settings → Payments**.

= How do I change how the booking form looks? =

Choose Coast, Bloom or Tempo under **Settings → Booking form**; that design is used everywhere. To use a different design on one page, pick it in the Booking form block's settings, or add it to the shortcode: `[solo-booking design="coast"]`, `[solo-booking design="bloom"]` or `[solo-booking design="tempo"]`.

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

Yes. All text uses the `solo-booking` text domain, and the admin screens and booking form follow right-to-left languages.

= Will updating from 1.0 keep my data? =

Yes. Updating keeps every service, booking, payment and setting. Each service gets a colour, and payments get their paid date and any refund made in Stripe, filled in from what was already stored.

== Screenshots ==

1. The booking form (Coast design): pick a service, a date and a time.
2. The booking form on a phone.
3. Your dashboard: who is next, the rest of today and your month.
4. Bookings by day, with the week beside them.
5. Your services, with price, duration and deposit.
6. Settings: weekly hours and time off.
7. Your clients, with their bookings and payments.
8. Payments for any period, with refunds and cash to collect.

== Credits ==

Solo Booking bundles these fonts, each under the SIL Open Font License 1.1 (licence texts ship in build/fonts/). They are subset to Latin, Latin Extended and common symbols to keep them small; other scripts use your system fonts.

* Inter by The Inter Project Authors — https://github.com/rsms/inter
* Literata by The Literata Project Authors — https://github.com/googlefonts/literata
* Cardo by David J. Perry — https://scholarsfonts.net/cardofnt.html

== Changelog ==

= 1.1.0 =
* New look for every screen: dashboard, bookings, clients, services, payments and settings, with page layout options (statistics, coastal background, section icons, reduced motion).
* Dashboard: up next with a countdown, the rest of today with free gaps, a month calendar, what needs your attention, and statistics for any period.
* Bookings: an agenda by day with a week timeline, search, filters and sorting, a booking panel, and a new-booking slot picker that recovers when a time is taken.
* Clients: sort and filter (returning, no next booking), a profile with every booking, Book again, and CSV export.
* Payments: a new screen with periods, status tabs, receipts with refunds, cash to collect, totals by method, and CSV export.
* Settings: seven sections with search, one save for all changes (Ctrl/Cmd+S), a client preview, an availability editor with split hours, copy to other days, time off and custom hours, and an email template editor with preview.
* Booking form: three designs (Coast, Bloom, Tempo), chosen in Settings, in the block, or with the shortcode `design` attribute; clearer states for no free times, a taken time, a declined card and the manage page.
* Stripe: guided setup with a connection check that never shows saved keys; refunds made in Stripe now show on the payment.
* Only supported currencies can be saved.
* Smaller downloads: the bundled fonts are subset.
* Accessibility and right-to-left fixes across the admin screens and the booking form.

= 1.0.0 =
* Initial release: services with deposits, weekly availability and time off, Stripe and pay-at-appointment cash, confirmation/reminder/cancellation emails, client self-cancellation links, admin bookings, a clients list, editable client emails, CSV export of bookings, and a Booking form block plus the `[solo-booking]` shortcode.

== Upgrade Notice ==

= 1.1.0 =
A redesign of every screen and the booking form, a new Payments screen and Stripe refunds. Your data is kept; back up your site before updating, as with any update.

= 1.0.0 =
First public release.
