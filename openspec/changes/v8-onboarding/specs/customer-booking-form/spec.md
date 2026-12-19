## MODIFIED Requirements

### Requirement: Booking page detection includes the block
The booking page lookup SHALL treat a published page that contains the block the same as one that contains the shortcode, and the publish action (`POST /setup/booking_page`) SHALL reuse such a page or create a new booking page using the block, reporting which happened with `created`.

#### Scenario: Existing block page is found
- **WHEN** no booking page is recorded and a published page contains the block
- **THEN** that page is recorded and returned as the booking page

#### Scenario: Setup creates a block page
- **WHEN** the owner confirms publishing the booking page and none exists
- **THEN** a published page is created whose content is the booking form block and the response has `created: true`

#### Scenario: Publish reuses a page
- **WHEN** the owner confirms publishing and a published page already holds the block or shortcode
- **THEN** no page is created and the response has `created: false`
