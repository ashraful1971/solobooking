## MODIFIED Requirements

### Requirement: Booking form block
The plugin SHALL register a dynamic block `solo-booking/booking-form` whose front-end output is identical to the `[solo-booking]` shortcode output for the same design, and whose editor view is a static preview that makes no public booking API calls. The block SHALL have one optional string attribute `design`; absent, empty or unknown values use the site's `form_design` setting.

#### Scenario: Block renders the form
- **WHEN** a published page contains the `solo-booking/booking-form` block and a visitor opens it
- **THEN** the page contains the booking form mount point and the front-end script is enqueued, as with the shortcode

#### Scenario: Block saved before the attribute existed
- **WHEN** a page whose content is `<!-- wp:solo-booking/booking-form /-->` is rendered
- **THEN** the mount point carries the site's `form_design` value and `has_block()` / booking-page detection still find the block

#### Scenario: Block with a design override
- **WHEN** a page contains `<!-- wp:solo-booking/booking-form {"design":"tempo"} /-->` and the site design is `coast`
- **THEN** the rendered mount point has `data-design="tempo"` and `soloBooking.design` is `tempo`

#### Scenario: Invalid design attribute
- **WHEN** the block content carries `{"design":"neon"}` or `{"design":42}`
- **THEN** the form renders with the site's `form_design` value and no PHP notice is raised

#### Scenario: Placeholder in the editor
- **WHEN** the owner inserts the block in the block editor
- **THEN** the editor shows a labelled preview card for the booking form, the design name, and an "Open settings" link, and no request is made to `solo-booking/v1` public endpoints

#### Scenario: Choosing a design in the inspector
- **WHEN** the owner selects the block, opens the inspector and picks "Bloom"
- **THEN** the preview card names "Bloom" and shows the Bloom thumbnail, and the block's saved comment contains `"design":"bloom"`

#### Scenario: Returning to the site setting
- **WHEN** the owner picks "Use site setting" after choosing a design
- **THEN** the `design` attribute is removed so the saved comment is `<!-- wp:solo-booking/booking-form /-->` and the preview names the site setting's design with the note "Site setting"

#### Scenario: Keyboard and labels
- **WHEN** the owner tabs through the inspector panel
- **THEN** the design control is a labelled group reachable by keyboard, arrow keys change the selection and the preview card's design name is announced through an `aria-live="polite"` region

#### Scenario: Narrow editor canvas
- **WHEN** the block is previewed in a 390px wide editor canvas
- **THEN** the thumbnail stacks above the text and nothing overflows horizontally

#### Scenario: Reduced motion
- **WHEN** the owner's OS requests reduced motion
- **THEN** the preview card has no transition or animation

## ADDED Requirements

### Requirement: Block inspector design control
The block inspector SHALL offer a "Design" control with the options "Use site setting (<name>)", Coast, Bloom and Tempo, and the editor preview SHALL name and depict the design that will be used on the page.

#### Scenario: Control options
- **WHEN** the owner selects the block with a site design of `coast`
- **THEN** the inspector lists "Use site setting (Coast)", "Coast", "Bloom" and "Tempo" with the first selected

### Requirement: Shortcode design attribute
The `[solo-booking]` shortcode SHALL accept an optional `design` attribute validated against the same whitelist as the block (`coast`, `bloom`, `tempo`, case-insensitive, trimmed). A missing, empty or unknown value SHALL fall back to the site's `form_design` setting and SHALL NOT produce an error or visible warning.

#### Scenario: Valid override
- **WHEN** a page contains `[solo-booking design="bloom"]` and the site design is `coast`
- **THEN** the mount point has `data-design="bloom"` and `soloBooking.design` is `bloom`

#### Scenario: Mixed case and whitespace
- **WHEN** the shortcode is `[solo-booking design=" Tempo "]`
- **THEN** the effective design is `tempo`

#### Scenario: Unknown value
- **WHEN** the shortcode is `[solo-booking design="neon"]`
- **THEN** the effective design is the site's `form_design` value

#### Scenario: No attribute
- **WHEN** the shortcode is `[solo-booking]`
- **THEN** the output equals the output of the block without a `design` attribute

### Requirement: Effective design reaches the visitor form through one config seam
The effective design SHALL be resolved only on the server, once per render, with the precedence embed override, then site `form_design`, then `coast`, and SHALL be handed to the front end as `soloBooking.design` and mirrored as `data-design` on the `#solo-booking` mount element. The visitor form SHALL render exactly that design and SHALL NOT offer any design selector to visitors.

#### Scenario: Precedence
- **WHEN** the site design is `bloom` and an embed passes `design="tempo"`
- **THEN** the effective design is `tempo`; and with no override it is `bloom`; and with a corrupt stored site value and no override it is `coast`

#### Scenario: No visitor control
- **WHEN** a visitor opens a page embedding the form with any design
- **THEN** no control for changing the design exists in the form or in the page URL handling (a `?design=` query parameter has no effect)

#### Scenario: Both embed methods agree
- **WHEN** a block with `design` `bloom` and a shortcode with `design="bloom"` render
- **THEN** their output is byte-identical

### Requirement: Embed instructions come from one source
Every place that tells the owner how to embed the form (the dashboard embed dialog, the block editor preview, Settings → Booking form) SHALL take the block name (`solo-booking/booking-form`), the block title ("Booking form"), the shortcode text and the "one method per page" guidance from one shared module, so the strings and the copied shortcode are identical everywhere. The copied shortcode for a non-default design SHALL include the `design` attribute only when the owner chose one.

#### Scenario: Shortcode copy
- **WHEN** the owner copies the shortcode from the embed dialog with no design chosen
- **THEN** the clipboard holds exactly `[solo-booking]`

#### Scenario: Shortcode copy with a design
- **WHEN** the owner picks Bloom in the embed dialog's optional design choice and copies the shortcode
- **THEN** the clipboard holds exactly `[solo-booking design="bloom"]`

#### Scenario: Block name consistency
- **WHEN** the embed dialog tells the owner which block to insert
- **THEN** the name it shows equals the title the block inserter lists ("Booking form") and the registered block name is `solo-booking/booking-form`
