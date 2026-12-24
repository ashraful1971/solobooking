## ADDED Requirements

### Requirement: Booking form design is resolved on the server
The booking form configuration (block and shortcode alike) SHALL include `design`, the effective
form design: for a user with `manage_options`, a valid `sb_design_preview` query value; otherwise
the stored `form_design` when valid; otherwise `coast`. The preview parameter SHALL never change
the stored option and SHALL be ignored for visitors.

#### Scenario: Default
- **WHEN** no `form_design` option is stored
- **THEN** the localized config has `design` 'coast'

#### Scenario: Saved design
- **WHEN** `form_design` is 'bloom'
- **THEN** the localized config has `design` 'bloom'

#### Scenario: Invalid stored value
- **WHEN** the stored `form_design` is 'neon'
- **THEN** the localized config has `design` 'coast'

#### Scenario: Owner preview
- **WHEN** an administrator opens the booking page with `?sb_design_preview=tempo` while `form_design` is 'bloom'
- **THEN** the config has `design` 'tempo' and the stored option is still 'bloom'

#### Scenario: Visitor cannot override
- **WHEN** a logged-out visitor opens the booking page with `?sb_design_preview=tempo` while `form_design` is 'bloom'
- **THEN** the config has `design` 'bloom'
