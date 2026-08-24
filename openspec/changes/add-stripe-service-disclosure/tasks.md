## 1. Readme updates

- [ ] 1.1 Add a "Third Party Services" (or equivalent) section to `readme.txt`'s Description
      stating: Solo Booking uses Stripe to process card payments; when a customer pays by card,
      their payment details are sent directly to Stripe (not stored by the plugin); link to
      Stripe's Terms of Service (https://stripe.com/legal) and Privacy Policy
      (https://stripe.com/privacy). Verify by re-reading the rendered section for clarity and
      accuracy against how `classes/App/Services/Stripe.php` actually handles data.
- [ ] 1.2 Confirm this disclosure applies only when Stripe is actually configured/used — cash
      -only installs don't send any customer data to Stripe — and phrase the disclosure
      accordingly (e.g. "If you enable Stripe card payments, ...").

## 2. Compatibility metadata

- [ ] 2.1 At submission time, check the actual latest released WordPress version and update
      `readme.txt:5` (`Tested up to:`) and `solo-booking.php`'s `Requires at least:` header if
      needed to stay consistent. Verify: the declared version matches a real, shipped WordPress
      release.

## 3. Verification

- [ ] 3.1 Run the readme through the WordPress.org readme validator
      (https://wordpress.org/plugins/developers/readme-validator/) or the Plugin Check plugin's
      readme checks, and resolve any flagged issues beyond the two above.
