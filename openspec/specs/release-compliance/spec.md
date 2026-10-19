# release-compliance Specification

## Purpose
Defines the WordPress.org listing requirements the plugin's `readme.txt` must satisfy before
submission, covering third-party service disclosure and accurate compatibility metadata.

## Requirements

### Requirement: Third-party services are disclosed in the readme
`readme.txt` SHALL disclose any external service the plugin connects to, naming the service,
what data is sent to it and why, and linking its terms of service and privacy policy.

#### Scenario: Stripe disclosure present
- **WHEN** `readme.txt` is reviewed
- **THEN** it contains a statement naming Stripe as the payment processor used for card
  payments, describing that payment and billing data is sent to Stripe to process a charge
- **AND** it links to Stripe's Terms of Service and Privacy Policy

### Requirement: Tested up to declares an actually-released WordPress version
`readme.txt`'s `Tested up to:` field SHALL name a WordPress version that has actually been
released as of submission time.

#### Scenario: Tested up to is accurate at submission time
- **WHEN** the plugin is submitted to WordPress.org
- **THEN** the `Tested up to:` value in `readme.txt` matches a WordPress version already
  publicly released
