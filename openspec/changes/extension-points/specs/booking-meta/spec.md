# Spec Delta

## Purpose

Lets add-ons attach their own key/value data to bookings and services, so they don't have to change
core tables. Every key is declared up front: how it is cleaned, who may write it, and whether it is
personal data.

## ADDED Requirements

### Requirement: Meta keys are registered
The registration object SHALL accept a meta key for `booking` or `booking_type`. Each key has a sanitizer, a label, whether it appears in REST responses, whether the visitor form may write it (bookings only), and whether it is personal data. Only registered keys SHALL be stored. Writes to any other key SHALL be dropped silently.

#### Scenario: Unregistered key
- **WHEN** an admin request saves a booking with `meta: { "pro_zoom": "x", "evil": "y" }` and only `pro_zoom` is registered
- **THEN** `pro_zoom` is stored and `evil` is not

#### Scenario: Duplicate registration
- **WHEN** two add-ons register the booking key `pro_zoom`
- **THEN** the second registration is ignored and a `_doing_it_wrong` notice names the key

### Requirement: Meta is stored per record and removed with it
Booking meta and service meta SHALL each live in their own table, one row per record and key, with values of any length. Deleting a booking or a service SHALL delete its meta.

#### Scenario: Round trip
- **WHEN** a booking is saved with meta `pro_zoom` = `https://zoom.us/j/1`
- **THEN** reading the booking's meta returns that exact value

#### Scenario: Service deleted
- **WHEN** a service with meta is deleted
- **THEN** none of its meta rows remain

### Requirement: Meta is sanitized and validated on write
Each registered key's sanitizer SHALL run before the value is stored. When a sanitizer reports an error, the request SHALL answer 422 with `errors.meta.<key>` set to the message, and nothing from that request SHALL be stored: neither the record change nor any meta.

#### Scenario: Invalid value
- **WHEN** the sanitizer of `pro_zoom` rejects `notaurl`
- **THEN** the response is 422 with `errors["meta.pro_zoom"]` and the booking is unchanged

#### Scenario: Value cleaned
- **WHEN** the sanitizer trims `"  abc  "` to `"abc"`
- **THEN** `"abc"` is stored

### Requirement: Admin requests read and write meta
Admin create and update requests for bookings and services SHALL accept a `meta` object. Every admin booking and service response SHALL include `meta`, holding only the keys registered to appear in responses (an empty object when there are none). Visitor-facing responses SHALL NOT include meta. Meta not sent in a request SHALL be left as it is. A key sent as `null` SHALL be deleted.

#### Scenario: Partial update
- **WHEN** a booking has `pro_a` and `pro_b`, and an update sends `meta: { "pro_a": "new" }`
- **THEN** `pro_a` is `new` and `pro_b` is unchanged

#### Scenario: Delete a key
- **WHEN** an update sends `meta: { "pro_a": null }`
- **THEN** `pro_a` is removed and no longer appears in the response

#### Scenario: Hidden key
- **WHEN** a key is registered as not shown in REST responses
- **THEN** it is stored but never appears in `meta` in any response

#### Scenario: Visitor responses
- **WHEN** a visitor opens their manage link for a booking with meta
- **THEN** the response has no `meta` field

### Requirement: Visitors write only public meta
The public booking request SHALL accept a `meta` object. Only booking keys registered as writable by visitors SHALL be stored from it. Their sanitizer errors SHALL answer 422 before any booking is created.

#### Scenario: Public key
- **WHEN** a visitor books with `meta: { "pro_referral": "friend" }` and that key is public
- **THEN** the booking is created with that meta

#### Scenario: Private key from a visitor
- **WHEN** a visitor sends `meta: { "pro_internal_note": "x" }` and that key is not public
- **THEN** the booking is created and that key is not stored

#### Scenario: Invalid public value
- **WHEN** a public key's sanitizer rejects the visitor's value
- **THEN** the response is 422 with `errors["meta.pro_referral"]` and no booking or slot hold is created

### Requirement: Personal meta follows WordPress privacy tools
Booking meta registered as personal SHALL appear, with its label, in the plugin's personal data export for the booking's client. It SHALL be deleted by the plugin's personal data eraser.

#### Scenario: Export
- **WHEN** an administrator exports personal data for a client whose booking has personal key `pro_phone`
- **THEN** the export lists `pro_phone`'s label and value under that booking

#### Scenario: Erase
- **WHEN** the eraser runs for that client
- **THEN** `pro_phone` is deleted from their bookings and non-personal keys stay
