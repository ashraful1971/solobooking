# localization Specification

## Purpose
Defines the requirement that Solo Booking's interface is fully translatable — every
user-facing string, in both PHP and JavaScript, under the `solo-booking` text domain — and that
translations are actually delivered to the browser for both the admin panel and the customer
booking form.

## Requirements

### Requirement: Every user-facing JavaScript string is translatable
Every string presented to a user in the admin panel or the customer-facing booking form SHALL
be wrapped for translation under the `solo-booking` text domain, with no hardcoded
user-facing English literal remaining in `ui/src/`.

#### Scenario: Admin panel string is translatable
- **WHEN** any admin panel screen renders a label, button, empty state, or error message
- **THEN** that string is sourced through a translation function using the `solo-booking` text
  domain

#### Scenario: Customer booking form string is translatable
- **WHEN** the customer-facing booking form renders a label, button, validation message, or
  confirmation message
- **THEN** that string is sourced through a translation function using the `solo-booking` text
  domain

### Requirement: JavaScript translations are loaded in the browser
When a translation for the site's active locale exists, the system SHALL deliver it to both
the admin panel bundle and the customer-facing form bundle so translated strings actually
render, not just the underlying source strings.

#### Scenario: Admin panel loads a translation
- **WHEN** the site's active locale has an available translation for the `solo-booking` domain
- **THEN** the admin panel bundle renders using that translation

#### Scenario: Customer form loads a translation
- **WHEN** the site's active locale has an available translation for the `solo-booking` domain
- **THEN** the customer-facing booking form renders using that translation

#### Scenario: No translation available falls back to English source
- **WHEN** no translation exists for the site's active locale
- **THEN** the interface renders using the English source strings, unchanged from current
  behavior

### Requirement: The shipped POT file includes JavaScript-sourced strings
The `languages/solo-booking.pot` file SHALL include every translatable string extracted from
both the PHP and JavaScript source, so translators have a single complete source to work from.

#### Scenario: POT file completeness
- **WHEN** the POT file is regenerated from the current source
- **THEN** it contains message ids sourced from both `classes/` (PHP) and `ui/src/`
  (JavaScript)
