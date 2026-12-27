## 1. Readme updates

- [x] 1.1 Add a "Third Party Services" (or equivalent) section to `readme.txt`'s Description
      stating: Solo Booking uses Stripe to process card payments; when a customer pays by card,
      their payment details are sent directly to Stripe (not stored by the plugin); link to
      Stripe's Terms of Service (https://stripe.com/legal) and Privacy Policy
      (https://stripe.com/privacy). Verify by re-reading the rendered section for clarity and
      accuracy against how `classes/App/Services/Stripe.php` actually handles data. Confirmed:
      `Stripe::create()` only sends amount/currency/order-id metadata to the Payment Intents
      API and returns a client secret — the actual card number is entered into Stripe's own
      `PaymentElement` client-side (`ui/src/frontend/components/StripeCheckout.jsx`) and never
      passes through Solo Booking's server at all, consistent with the disclosure's wording.
- [x] 1.2 Confirm this disclosure applies only when Stripe is actually configured/used — cash
      -only installs don't send any customer data to Stripe — and phrase the disclosure
      accordingly (e.g. "If you enable Stripe card payments, ..."). Done — opens with "If you
      enable Stripe as a payment option, ..." and closes with an explicit cash-only carve-out.

## 2. Compatibility metadata

- [x] 2.1 At submission time, check the actual latest released WordPress version and update
      `readme.txt:5` (`Tested up to:`) and `solo-booking.php`'s `Requires at least:` header if
      needed to stay consistent. Verify: the declared version matches a real, shipped WordPress
      release. Checked via web search: WordPress 7.0 ("Armstrong") shipped May 20, 2026, with
      7.0.2 (a security release) out July 17, 2026; 7.1 is still at RC1 as of early August 2026,
      not yet stable. `Tested up to: 7.0` already names a real, shipped release — no change
      needed. `Requires at least: 6.2` is an independent minimum-support floor, unaffected by
      this check.

## 3. Verification

- [~] 3.1 Skipped: the WordPress.org readme validator and the Plugin Check plugin both require
      either a live network request to a specific external validator or a running WordPress
      instance with the plugin installed, neither available in this environment. Manually
      reviewed the readme structure instead (header fields, `== Description ==`/`=
      Subheading =` sections, Installation, FAQ, Changelog) against the standard readme.txt
      format and found no structural issues. Left for a real run of the validator/Plugin Check
      before submission.
