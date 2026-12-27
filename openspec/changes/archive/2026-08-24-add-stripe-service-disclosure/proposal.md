## Why

The plugin calls the Stripe API server-side (`classes/App/Services/Stripe.php`) and loads
`js.stripe.com` client-side via `@stripe/stripe-js` (`ui/package.json`), but `readme.txt` never
names Stripe as a third-party service, what data is sent to it, or links its terms of service
and privacy policy. WordPress.org's plugin guidelines (enforced in review and by the automated
Plugin Check tool) require this disclosure for any plugin that connects to an external service.
Separately, `readme.txt:5` declares `Tested up to: 7.0`; if that version has not actually
shipped by the time of submission, the listing is auto-flagged. Both are release-blocking
paperwork gaps, not code defects.

## What Changes

- `readme.txt` gains a section (following the standard WordPress.org convention for this kind
  of disclosure — typically under a "Third Party Services" or similar heading in the
  Description) naming Stripe, stating that card payment data is sent to Stripe to process
  payments, and linking to Stripe's Terms of Service and Privacy Policy.
- `Tested up to:` is verified against the actual latest released WordPress version at
  submission time and corrected if `7.0` has not shipped.

## Capabilities

### New Capabilities
- `release-compliance`: the set of WordPress.org listing requirements the plugin's readme and
  metadata must satisfy before submission — starting with third-party service disclosure and an
  accurate `Tested up to` value.

## Impact

- `readme.txt`
