# admin-responsive Specification

## Purpose

TBD - created by archiving change responsive-admin. Update Purpose after archive.

## Requirements

### Requirement: Admin screens fit phone widths
Every admin screen SHALL fit the viewport without horizontal page scroll at widths of 390px and above, and interactive controls SHALL be at least 40px tall at 782px and below.

#### Scenario: Availability on a phone
- **WHEN** the owner opens Settings > Availability at 390px
- **THEN** the page and plugin root are no wider than the viewport and each day's hours stack under the day label

#### Scenario: Bookings on a phone
- **WHEN** the owner opens Bookings at 390px
- **THEN** each booking row shows its time, client, service and status and opens the booking dialog, which fits the viewport width

### Requirement: Drawers are full-width sheets on mobile
Side drawers SHALL span the full viewport width at 782px and below; centred dialogs SHALL be no wider than 94% of the viewport.

#### Scenario: New booking drawer
- **WHEN** the owner taps New booking at 390px
- **THEN** the dialog is no wider than 94% of the viewport and scrolls vertically within it

### Requirement: Bookings layout follows the V8 breakpoints
The Bookings screen SHALL place the agenda and the week panel side by side above 1000px (week
column `clamp(360px, 32%, 416px)`, 324px at 1250px and below), stack the week panel below the agenda
at 1000px and below, wrap the toolbar with a full-width search and hide row price and chevron at
760px and below, and hide row avatars at 395px and below. Row heights SHALL compact when the
viewport is 840px tall or less. Hovering a row SHALL NOT change its size or position.

#### Scenario: Desktop
- **WHEN** Bookings renders at 1920×972
- **THEN** the week panel is to the inline-end of the agenda, 416px wide or less, and both panels have equal height

#### Scenario: Tablet
- **WHEN** Bookings renders at 820px wide
- **THEN** the week panel is below the agenda, at full width, and selecting a day scrolls the agenda into view

#### Scenario: Phone
- **WHEN** Bookings renders at 390×844
- **THEN** there is no horizontal page scroll, rows show time, avatar, name/service and status without price or chevron, and controls are at least 40px tall

#### Scenario: Row hover is stable
- **WHEN** the pointer moves onto a row at 1366×768
- **THEN** the row's bounding box is unchanged and only its background and chevron change

### Requirement: Bookings motion honours reduced motion
Week-panel blocks SHALL grow in from the inline-start and date headings SHALL fade in, only when
motion is allowed; with `prefers-reduced-motion: reduce` or the Reduce motion preference no
animation or transition SHALL run and every element SHALL render in its final state.

#### Scenario: Reduced motion
- **WHEN** Bookings renders with `prefers-reduced-motion: reduce` emulated
- **THEN** rail blocks and date headings report `animation-name: none` and blocks have their full width

#### Scenario: Right-to-left
- **WHEN** the site language is RTL
- **THEN** the timeline starts at the inline-start (right), blocks grow from the right and row chevrons point left
