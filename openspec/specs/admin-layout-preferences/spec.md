# admin-layout-preferences Specification

## Purpose

TBD - created by archiving change v8-design-system. Update Purpose after archive.

## Requirements

### Requirement: Layout preferences menu in the page header
Every plugin screen header SHALL offer a layout-preferences button (sliders icon, accessible name
"Dashboard layout" on the dashboard and "Page layout" elsewhere) that opens a menu of switches: on
the dashboard Booking statistics, Coastal background, Section icons and Reduce motion; on other
screens Coastal background and Reduce motion. The plugin top bar option SHALL NOT be offered.

#### Scenario: Dashboard menu
- **WHEN** the owner activates the layout button on the dashboard
- **THEN** a menu titled "Dashboard layout" shows four labelled switches reflecting the saved values and the button reports `aria-expanded="true"`

#### Scenario: Other screens
- **WHEN** the owner opens the layout menu on Bookings
- **THEN** it is titled "Page layout" and shows only Coastal background and Reduce motion

#### Scenario: Keyboard and dismissal
- **WHEN** the owner opens the menu with the keyboard, toggles a switch with Space, then presses Escape
- **THEN** the switch changes, the menu closes and focus returns to the layout button; clicking or focusing outside also closes it

#### Scenario: Phone width
- **WHEN** the menu is opened at 390×844
- **THEN** it is fully inside the viewport

### Requirement: Preferences apply immediately
Changing a preference SHALL take effect without reloading: Coastal background shows or hides the
artwork, Reduce motion stops animations and transitions, Section icons shows or hides section
heading icons, and Booking statistics shows or hides the dashboard statistics.

#### Scenario: Turn off the coastal background
- **WHEN** the owner switches Coastal background off
- **THEN** the artwork disappears from the current screen at once

#### Scenario: Turn off section icons
- **WHEN** the owner switches Section icons off on the dashboard
- **THEN** section headings render without their icons

### Requirement: Preferences persist per user
Preferences SHALL be stored per WordPress user, returned with the admin app on load so the first
render already uses them, and default to statistics on, coastal background on, section icons on and
reduce motion off.

#### Scenario: Persist across reloads and devices
- **WHEN** the owner turns Coastal background off and later loads any plugin screen in another browser
- **THEN** the screen renders without the artwork on first paint

#### Scenario: Per user
- **WHEN** administrator A turns Reduce motion on
- **THEN** administrator B still sees motion and B's switch is off

#### Scenario: Defaults
- **WHEN** a user who never changed preferences opens the dashboard
- **THEN** statistics, coastal background and section icons are on and reduce motion is off

### Requirement: Preferences endpoint
The admin REST API SHALL accept a partial set of boolean preferences for the current user, ignore
unknown keys, reject non-boolean values, return the full saved set, and require the same admin
permission as the rest of the admin API.

#### Scenario: Save one preference
- **WHEN** an admin posts `{"coastal": false}`
- **THEN** the response is 200 with all four preferences and `coastal` false, and the other three unchanged

#### Scenario: Invalid value
- **WHEN** an admin posts `{"reduce_motion": "loud"}`
- **THEN** the response is 422 and nothing is saved

#### Scenario: Unknown key
- **WHEN** an admin posts `{"top_bar": true, "statistics": false}`
- **THEN** `statistics` is saved, `top_bar` is not stored, and the response has no `top_bar`

#### Scenario: Not an admin
- **WHEN** an anonymous visitor or a subscriber posts to the endpoint
- **THEN** the request is refused and nothing is saved

### Requirement: Failed preference save is recovered
If saving a preference fails, the UI SHALL restore the previous value, keep the menu usable, and
announce an error.

#### Scenario: Network failure
- **WHEN** the owner switches Coastal background off and the save request fails
- **THEN** the artwork returns, the switch shows on again, and an error toast "Couldn't save layout preference" is announced
