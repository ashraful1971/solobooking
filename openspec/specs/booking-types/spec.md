# booking-types Specification

## Purpose

TBD - created by archiving change harden-booking-integrity. Update Purpose after archive.

## Requirements

### Requirement: Booking type money fields are validated integer cents
`price` and `deposit_amount` SHALL be non-negative integers (minor units). A `percent` deposit
SHALL be 0-100. A `fixed` deposit SHALL NOT exceed the price. Violations are rejected with a
validation error.

#### Scenario: Invalid amounts
- **WHEN** a booking type is saved with a negative or fractional price or deposit, a percent
  deposit above 100, or a fixed deposit above the price
- **THEN** the request is rejected with a validation error

#### Scenario: Valid amounts
- **WHEN** price is 5000 and the deposit is a fixed 2000, or a percent 100
- **THEN** the booking type is saved

### Requirement: Deposit respects the Stripe minimum
While card is accepted, a booking type with a payable deposit above 0 and below 50 minor units SHALL be rejected on save.

#### Scenario: Below minimum
- **WHEN** a type is saved with a 30-cent deposit and card is accepted
- **THEN** a validation error explains the minimum

### Requirement: Price and deposit inputs are bounded
Price and fixed deposit SHALL be integer cents between 0 and 100000000; the server SHALL reject
non-integer strings. The service form SHALL show an inline error and block saving for unreadable
or overlarge amounts.

#### Scenario: Absurd price
- **WHEN** the owner types 1e400
- **THEN** an inline error shows and Create is disabled

### Requirement: Service active toggle is named
The active switch on a service row SHALL have the accessible name "Active: <service name>".

#### Scenario: Switch name
- **WHEN** a screen reader reads the switch
- **THEN** it announces "Active: <service name>"

### Requirement: Admin service list is filtered, searched and ordered before pagination
`GET booking_types` SHALL accept `status` (`all`|`active`|`hidden`), `search` (service name, at most
100 characters), `sort` (`created`), `direction` (`asc`|`desc`), `page` and `per_page` (capped at
100; default 10), apply them in the query before pagination, and return `total` for the filtered
match. An unknown `status` or an over-long `search` SHALL be rejected with 422. Order SHALL be
stable (id tie-break). Without parameters the response SHALL list every service by id ascending,
10 per page.

#### Scenario: Status filter before pagination
- **WHEN** 12 services exist, 3 of them hidden, and the admin requests `status=hidden&per_page=2`
- **THEN** `results` has 2 services, `total` is 3, `has_more` is true and every result is inactive

#### Scenario: Search matches names literally
- **WHEN** services "Strategy session" and "100% focus" exist and the admin searches `100%`
- **THEN** only "100% focus" is returned and `total` is 1

#### Scenario: Newest first
- **WHEN** the admin requests `sort=created&direction=desc`
- **THEN** results are ordered by id descending, and pages never repeat or skip a row

#### Scenario: Per-page cap
- **WHEN** the admin requests `per_page=500`
- **THEN** `limit` is 100

#### Scenario: Invalid status
- **WHEN** the admin requests `status=archived`
- **THEN** the response is 422 and nothing is returned

#### Scenario: Not an admin
- **WHEN** an anonymous visitor or a user without `manage_options` requests the list
- **THEN** the response is 401/403 and no service data is returned

### Requirement: Service list reports catalogue totals and per-service booking counts
Each listed service SHALL include `bookings_count`, the number of bookings of every status that
reference it. The list response SHALL include `counts` (`all`, `active`, `hidden`) for the whole
catalogue, unaffected by `status`, `search` or `page`, and `context` with the default buffer
minutes (`buffer_after` option) and the owner name option.

#### Scenario: Counts ignore filters
- **WHEN** 4 active and 1 hidden services exist and the admin lists `status=hidden&search=zzz`
- **THEN** `total` is 0 and `counts` is `{all: 5, active: 4, hidden: 1}`

#### Scenario: Booking count includes every status
- **WHEN** a service has one approved, one cancelled and one expired booking
- **THEN** its `bookings_count` is 3 and a service without bookings has 0

#### Scenario: Context
- **WHEN** the `buffer_after` option is 10 and the owner name is "Maya Bennett"
- **THEN** `context` is `{default_buffer: 10, owner_name: "Maya Bennett"}`

### Requirement: Service tile colour is assigned once and kept
Each service SHALL have a `tile_color` from the palette `peach, lilac, aqua, honey, blue, rose,
mint, orchid`, assigned on create starting at index `(id - 1) mod 8` and preferring a colour not
used by another service with the same initial, and SHALL NOT change on update, rename, hide or
reorder. `tile_color` SHALL NOT be writable through the service request.

#### Scenario: Assignment follows the V8 rule
- **WHEN** services 1–5 named Strategy, Discovery, Web, Portfolio, Brand are created in order
- **THEN** their colours are peach, lilac, aqua, honey, blue

#### Scenario: Same initial avoids a clash
- **WHEN** a service with id 9 and the same initial as service 1 (peach) is created
- **THEN** its colour is not peach

#### Scenario: Rename keeps the colour
- **WHEN** a service is renamed to a different initial
- **THEN** its `tile_color` is unchanged

#### Scenario: Client cannot set the colour
- **WHEN** a create or update body contains `tile_color: "rose"`
- **THEN** the stored colour is the server-assigned one

### Requirement: Deleting a booked service reports that it was archived
`DELETE booking_types/{id}` SHALL return `data.archived` true when the service had bookings (it is
set inactive and kept) and false when it was deleted. Service names SHALL be at most 255
characters; longer names SHALL be rejected with 422.

#### Scenario: Booked service
- **WHEN** a service with a cancelled booking is deleted
- **THEN** the response has `archived: true` and the service is listed as hidden

#### Scenario: Unbooked service
- **WHEN** a service without bookings is deleted
- **THEN** the response has `archived: false` and the service no longer exists

#### Scenario: Name too long
- **WHEN** a service is saved with a 256-character name
- **THEN** the request is rejected with a validation error

### Requirement: Bookings keep the name of the booked service
A booking SHALL store the service's name when it is made, and that name SHALL be shown for the booking in every admin screen, email, export, privacy export and on the manage page, and be matched by search.

#### Scenario: Service renamed
- **WHEN** "Massage" is booked and the service is then renamed "Deep tissue massage"
- **THEN** the existing booking still reads "Massage", is found by searching "Massage", and new bookings read "Deep tissue massage"
