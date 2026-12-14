## ADDED Requirements
### Requirement: Booking form block
The plugin SHALL register a dynamic block `solo-booking/booking-form` whose front-end output is identical to the `[solo-booking]` shortcode output, and whose editor view is a static placeholder.

#### Scenario: Block renders the form
- **WHEN** a published page contains the `solo-booking/booking-form` block and a visitor opens it
- **THEN** the page contains the booking form mount point and the front-end script is enqueued, as with the shortcode

#### Scenario: Placeholder in the editor
- **WHEN** the owner inserts the block in the block editor
- **THEN** the editor shows a labelled placeholder card for the booking form and no network calls to the public booking API are made

### Requirement: Booking page detection includes the block
The booking page lookup SHALL treat a published page that contains the block the same as one that contains the shortcode, and the setup action SHALL create a new booking page using the block.

#### Scenario: Existing block page is found
- **WHEN** no booking page is recorded and a published page contains the block
- **THEN** that page is recorded and returned as the booking page

#### Scenario: Setup creates a block page
- **WHEN** the owner creates the booking page from Get started and none exists
- **THEN** a published page is created whose content is the booking form block
